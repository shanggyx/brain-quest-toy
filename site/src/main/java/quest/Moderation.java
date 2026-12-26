package quest;

import static quest.Accounts.*;
import java.awt.Color;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.*;
import java.text.Normalizer;
import java.util.*;
import javax.imageio.ImageIO;
import javax.imageio.stream.MemoryCacheImageInputStream;
import javax.imageio.stream.MemoryCacheImageOutputStream;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

/** Screening rejects obvious abuse. Passing the filter never grants publication. */
@RestController
@RequestMapping("/api")
class Moderation {
    private final JdbcTemplate db;
    private final Accounts accounts;
    Moderation(JdbcTemplate db, Accounts accounts) {this.db=db;this.accounts=accounts;}

    // Keep this list short and review false positives. Separators and case are
    // removed only for matching. Existing usernames remain usable for login.
    private static final List<String> BLOCKED = List.of(
        "管理员","官方客服","系统通知","站点客服","admin","moderator","officialsupport",
        "色情","裸聊","约炮","招嫖","卖淫","强奸","黄色网站","成人网站","成人视频",
        "傻逼","傻比","操你妈","草泥马","去你妈","你妈死","他妈的","狗日的","废物去死",
        "赌博","博彩","赌场","代开发票","出售账号","加微信","刷单返利","毒品交易",
        "fuck","shit","bitch","porn","nigger","nazi","cunt","傻b","煞笔"
    );
    static String normalize(String input) {
        return input==null?"":Normalizer.normalize(input,Normalizer.Form.NFKC).strip();
    }
    static void screen(String text,String field) {
        String key=text.toLowerCase(Locale.ROOT).replaceAll("[ _·-]","");
        check(BLOCKED.stream().noneMatch(key::contains),400,field+"含不适宜内容，请更换");
    }
    static String nickname(String input) {
        String value=normalize(input);
        check(value.matches("[\\p{IsHan}A-Za-z0-9 _·-]{1,16}") &&
              value.matches(".*[\\p{IsHan}A-Za-z0-9].*"),400,
              "昵称限 1 至 16 个字符，可用汉字、字母、数字、空格、下划线、中点和短横线");
        screen(value,"昵称");
        return value;
    }

    record Upload(String image) {}
    private static final int INPUT_LIMIT=512*1024, SIZE=128;
    private static final String PNG="data:image/png;base64,", JPEG="data:image/jpeg;base64,";

    // Restrict the decoder, inspect dimensions before raster allocation, then
    // draw the centre square onto fresh RGB pixels. Never retain source bytes,
    // transparency, EXIF, comments, appended data or secondary frames.
    private static byte[] sanitize(String uri) {
        check(uri!=null&&(uri.startsWith(PNG)||uri.startsWith(JPEG)),400,"请使用 PNG 或 JPEG 图片");
        boolean png=uri.startsWith(PNG);
        try {
            byte[] input=Base64.getDecoder().decode(uri.substring(png?PNG.length():JPEG.length()));
            check(input.length<=INPUT_LIMIT,413,"头像不能超过 512 KiB");
            var reader=ImageIO.getImageReadersByFormatName(png?"png":"jpeg").next();
            try(var stream=new MemoryCacheImageInputStream(new ByteArrayInputStream(input))) {
                reader.setInput(stream,true,true);
                int w=reader.getWidth(0),h=reader.getHeight(0);
                check(w>0&&h>0&&w<=1024&&h<=1024,400,"头像的宽和高均不能超过 1024 像素");
                BufferedImage original=reader.read(0);
                int side=Math.min(w,h),x=(w-side)/2,y=(h-side)/2;
                var image=new BufferedImage(SIZE,SIZE,BufferedImage.TYPE_INT_RGB);
                var g=image.createGraphics();
                try {
                    g.setColor(Color.WHITE);
                    g.fillRect(0,0,SIZE,SIZE);
                    g.setRenderingHint(RenderingHints.KEY_INTERPOLATION,RenderingHints.VALUE_INTERPOLATION_BILINEAR);
                    g.drawImage(original,0,0,SIZE,SIZE,x,y,x+side,y+side,null);
                } finally {g.dispose();}
                var bytes=new ByteArrayOutputStream();
                try(var output=new MemoryCacheImageOutputStream(bytes)) {
                    check(ImageIO.write(image,"png",output),500,"头像转换失败");
                }
                return bytes.toByteArray();
            } finally {reader.dispose();}
        } catch (IOException|IllegalArgumentException|IndexOutOfBoundsException e) {
            throw new Problem(400,"无法读取图片，请换一张 PNG 或 JPEG");
        }
    }

    @Transactional @PostMapping("/profile/avatar")
    Object upload(@RequestBody Upload request) {
        UUID id=who().user().id();
        byte[] clean=sanitize(request.image());
        db.update("delete from rejected_avatars where expires_at<=now()");
        check(!db.queryForObject("select exists(select 1 from rejected_avatars where fingerprint=sha256(?) and expires_at>now())",
              Boolean.class,clean),400,"该图片未通过内容审核，请更换头像");
        db.update("""
            update users set pending_png=?,avatar_status='PENDING',review_reason='',
                review_version=review_version+1,submitted_at=now() where id=?
            """,clean,id);
        return Map.of("user",accounts.find(id));
    }
    @Transactional @DeleteMapping("/profile/avatar")
    Object clear() {
        UUID id=who().user().id();
        db.update("""
            update users set avatar_png=null,pending_png=null,avatar_status='NONE',
                 review_version=review_version+1 where id=?
            """,id);
        return Map.of("user",accounts.find(id));
    }
    @GetMapping(value="/avatar/{id}",produces=MediaType.IMAGE_PNG_VALUE)
    ResponseEntity<byte[]> image(@PathVariable UUID id) {
        return db.query("""
            select avatar_png from users where id=? and avatar_png is not null and not blocked and not hidden
            """,(rs,n)->rs.getBytes(1),id).stream().findFirst()
            .map(bytes->ResponseEntity.ok().contentType(MediaType.IMAGE_PNG).body(bytes))
            .orElseGet(()->ResponseEntity.notFound().build());
    }

    @GetMapping("/admin/reviews")
    Object queue(@RequestParam(defaultValue="") String q) {
        check(q.length()<=64,400,"关键词过长");
        return Map.of("reviews",db.queryForList("""
            select id as "userId",username,nickname,nickname_status as "nicknameStatus",
                avatar_status as "avatarStatus",review_version as version,
                case when pending_png is not null then
                  'data:image/png;base64,'||replace(encode(pending_png,'base64'),chr(10),'')
                end as image
            from users where not blocked and role='USER' and
                (strpos(username,lower(?))>0 or strpos(nickname,?)>0) and
                (nickname_status='PENDING' or avatar_status='PENDING')
            order by submitted_at desc,id limit 30
            """,q,q));
    }

    record Decision(long version,Boolean nicknameApproved,Boolean avatarApproved,String reason) {}
    @Transactional @PatchMapping("/admin/reviews/{id}")
    Object review(@PathVariable UUID id,@RequestBody Decision d) {
        Boolean name=d.nicknameApproved(),image=d.avatarApproved();
        check(name!=null||image!=null,400,"请选择审核结果");
        String reason=normalize(d.reason());
        check(reason.length()<=120 && !reason.matches("(?s).*[<>\\p{Cc}].*"),400,"请填写 120 字以内的纯文本说明");
        String stale="资料已更新，请刷新审核列表";
        // Lock the exact revision the reviewer saw. A replacement upload must
        // never inherit an earlier approval, even with two admins online.
        var rows=db.queryForList("""
            select nickname_status,avatar_status from users
            where id=? and review_version=? and role='USER' and not blocked for update
            """,id,d.version());
        check(rows.size()==1,409,stale);
        var current=rows.getFirst();
        if (name!=null) {
            check("PENDING".equals(current.get("nickname_status")),409,stale);
            db.update("""
                update users set public_name=case when ? then nickname else public_name end,
                    nickname_status=? where id=?
                """,name,name?"APPROVED":"REJECTED",id);
        }
        if (image!=null) {
            check("PENDING".equals(current.get("avatar_status")),409,stale);
            if(!image){
                db.update("""
                    insert into rejected_avatars(fingerprint,expires_at)
                    select sha256(pending_png),now()+interval '30 days' from users where id=? and pending_png is not null
                    on conflict(fingerprint) do update set expires_at=excluded.expires_at
                    """,id);
            }else{
                check(!db.queryForObject("""
                    select exists(select 1 from users u join rejected_avatars r on r.fingerprint=sha256(u.pending_png)
                    where u.id=? and r.expires_at>now())
                    """,Boolean.class,id),409,"同图已有驳回记录，请拒绝本次上传并说明原因");
            }
            db.update("""
                update users set avatar_png=case when ? then pending_png else avatar_png end,
                    pending_png=null,avatar_status=? where id=?
                """,image,image?"APPROVED":"REJECTED",id);
        }
        db.update("update users set review_reason=?,review_version=review_version+1 where id=?",reason,id);
        db.update("insert into admin_log(actor,target,action) values (?,?,?)",who().user().id(),id,
            "profile version="+d.version()+" name="+name+" avatar="+image+" reason="+reason);
        return Map.of("ok",true);
    }
}
