package quest;

import java.util.*;
import java.time.*;
import java.security.*;
import javax.crypto.spec.SecretKeySpec;
import jakarta.servlet.http.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import com.nimbusds.jose.jwk.source.ImmutableSecret;

@RestController
@RequestMapping("/api")
class Accounts {
    // Only returned to the account owner. Public boards select approved fields separately.
    record User(UUID id,String username,String nickname,String avatar,String role,boolean syncEnabled,
                String displayName,String avatarUrl,String nicknameStatus,String avatarStatus,String reviewReason){}
    record Identity(User user,UUID sid){}
    record Credentials(String username,String password,String nickname,String avatar,boolean syncEnabled){}
    record Profile(String nickname,String avatar,boolean syncEnabled){}
    record Login(User user,String accessToken){}
    record Session(UUID sid,UUID owner){}
    final JdbcTemplate db;
    final Argon2PasswordEncoder encoder;
    final JwtEncoder signer;
    final JwtDecoder decoder;
    final boolean tls;
    private final SecureRandom random=new SecureRandom();
    static class Problem extends RuntimeException {
        final int status;
        Problem(int status,String message){super(message);this.status=status;}
    }
    static void check(boolean test,int code,String msg){if(!test)throw new Problem(code,msg);}
    Accounts(JdbcTemplate db, Argon2PasswordEncoder encoder,@Value("${site.secret}")String secret,@Value("${site.origin}")String origin){
        this.db=db;this.encoder=encoder;
        tls=origin.startsWith("https://");
        check(tls||origin.matches("http://127\\.0\\.0\\.1:\\d+"),500,"外网需配置 HTTPS");
        byte[] raw=Base64.getDecoder().decode(secret);
        check(raw.length>=32,500,"请配置令牌密钥");
        var key=new SecretKeySpec(raw,"HmacSHA256");
        signer=new NimbusJwtEncoder(new ImmutableSecret<>(key));
        decoder=NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
    }
    @Bean ApplicationRunner bootstrap(@Value("${site.admin}") String password){
        return args->{
            if(!password.isBlank()){
                check(password.length()>=16,500,"管理员密码长度不足");
                db.update("insert into users(id,username,nickname,password_hash,role,avatar,hidden) values (?,'admin','站点管理员',?,'ADMIN','sage',true) on conflict do nothing",
                    UUID.randomUUID(),encoder.encode(password));
            }
            db.update("delete from sessions where expires_at<=now()");
        };
    }
    User find(UUID uid){
        return db.query("""
            select username,nickname,avatar,role,sync_enabled,nickname_status,avatar_status,review_reason,
                   coalesce(public_name,'玩家'||left(replace(id::text,'-',''),8)) as display_name,
                   case when avatar_png is not null then '/api/avatar/'||id||'?v='||review_version end as avatar_url
              from users where id=? and not blocked
            """,(rs,i)->new User(uid,rs.getString("username"),
            rs.getString("nickname"),rs.getString("avatar"),rs.getString("role"),rs.getBoolean("sync_enabled"),
            rs.getString("display_name"),rs.getString("avatar_url"),rs.getString("nickname_status"),
            rs.getString("avatar_status"),rs.getString("review_reason")),uid)
            .stream().findFirst().orElseThrow(()->new Problem(401,"账号不可用，请重新登录"));
    }
    static Identity who(){return (Identity)SecurityContextHolder.getContext().getAuthentication().getPrincipal();}
    boolean authorize(HttpServletRequest req){
        try{
            String bearer=req.getHeader("Authorization");
            if(!bearer.startsWith("Bearer "))return false;
            Jwt jwt=decoder.decode(bearer.substring(7));
            UUID uid=UUID.fromString(jwt.getSubject()),sid=UUID.fromString(jwt.getClaimAsString("sid"));
            if(!"quest-site".equals(jwt.getClaimAsString("iss"))||!jwt.getAudience().contains("quest-api")||
                !jwt.getExpiresAt().isAfter(Instant.now())||!uid.toString().equals(req.getHeader("X-Account-Id")))return false;
            if(db.queryForObject("select count(*) from sessions where id=? and user_id=? and expires_at>now()",Integer.class,sid,uid)!=1)return false;
            User u=find(uid);
            var auth=new UsernamePasswordAuthenticationToken(new Identity(u,sid),null,List.of(new SimpleGrantedAuthority("ROLE_"+u.role())));
            SecurityContextHolder.getContext().setAuthentication(auth);
            return true;
        }catch(JwtException|IllegalArgumentException|Problem e){return false;}
    }
    private static String digest(String raw){
        try{return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(raw.getBytes(java.nio.charset.StandardCharsets.UTF_8)));}
        catch(NoSuchAlgorithmException ex){throw new IllegalStateException(ex);}
    }
    private void cookie(HttpServletResponse p,String token){
        p.addHeader("Set-Cookie",ResponseCookie.from("quest_refresh",token).httpOnly(true).secure(tls).sameSite("Strict")
           .path("/api/auth").maxAge(token.isEmpty()?Duration.ZERO:Duration.ofDays(14)).build().toString());
    }
    private Login issue(User u,UUID sid,HttpServletResponse p,String device){
        byte[] bytes=new byte[36];
        random.nextBytes(bytes);
        String refresh=Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        if(device!=null)db.update("insert into sessions(id,user_id,refresh_hash,expires_at,device) values(?,?,?,now()+interval '14 days',left(?,180))",
            sid,u.id(),digest(refresh),device);
        else db.update("update sessions set refresh_hash=?,last_seen=now() where id=?",digest(refresh),sid);
        var now=Instant.now();
        var claims=JwtClaimsSet.builder().subject(u.id().toString()).issuer("quest-site").audience(List.of("quest-api"))
            .issuedAt(now).expiresAt(now.plusSeconds(900)).claim("sid",sid.toString()).id(UUID.randomUUID().toString()).build();
        var token=signer.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(),claims));
        cookie(p,refresh);
        return new Login(u,token.getTokenValue());
    }
    static String profile(String nickname,String avatar){
        check(avatar!=null&&Set.of("cat","maodie","ember","sage").contains(avatar),400,"请选择头像");
        return Moderation.nickname(nickname);
    }
    static String username(Credentials c){
        String username=Moderation.normalize(c.username());
        check(username.matches("[A-Za-z0-9_]{3,24}"),400,"账号限 3 至 24 位字母、数字或下划线");
        check(c.password()!=null&&c.password().length()>=10&&c.password().length()<=72&&!c.password().isBlank(),400,"密码需 10 至 72 个字符");
        return username.toLowerCase(Locale.ROOT);
    }
    @Transactional @PostMapping("/auth/register")
    Login register(@RequestBody Credentials c,@RequestHeader(value="User-Agent",defaultValue="未知设备") String device,HttpServletResponse p){
        String username=username(c);
        String nickname=profile(c.nickname(),c.avatar());
        check(!username.equals("admin"),409,"账号已被使用");
        Moderation.screen(username,"账号");
        UUID id=UUID.randomUUID();
        try{
            db.update("insert into users(id,username,nickname,password_hash,avatar,sync_enabled) values (?,?,?,?,?,?)",
                id,username,nickname,encoder.encode(c.password()),c.avatar(),c.syncEnabled());
        }catch(DuplicateKeyException e){throw new Problem(409,"账号已被使用");}
        return issue(find(id),UUID.randomUUID(),p,device);
    }
    @Transactional @PostMapping("/auth/login")
    Login login(@RequestBody Credentials c,@RequestHeader(value="User-Agent",defaultValue="未知设备") String device,HttpServletResponse p){
        var users=db.queryForList("select id,password_hash,blocked from users where username=?",username(c));
        check(!users.isEmpty()&&encoder.matches(c.password(),(String)users.getFirst().get("password_hash")),401,"账号或密码错误");
        check(!Boolean.TRUE.equals(users.getFirst().get("blocked")),403,"此账号已停用");
        return issue(find((UUID)users.getFirst().get("id")),UUID.randomUUID(),p,device);
    }
    @Transactional(noRollbackFor=Problem.class) @PostMapping("/auth/refresh")
    Login refresh(@CookieValue(value="quest_refresh",defaultValue="") String raw,@RequestHeader(value="X-Account-Id",required=false) String expected,HttpServletResponse p){
        if(raw.isEmpty())return new Login(null,null);
        String hash=digest(raw);
        var matches=db.query("select id,user_id from sessions where refresh_hash=? and expires_at>now() for update",
            (rs,i)->new Session(rs.getObject(1,UUID.class),rs.getObject(2,UUID.class)),hash);
        if(matches.isEmpty()){
            db.update("delete from sessions where id in(select session_id from consumed_tokens where token_hash=?)",hash);
            cookie(p,"");return new Login(null,null);
        }
        Session s=matches.getFirst();
        check(expected==null||s.owner().toString().equals(expected),409,"账号已切换，请刷新");
        User u=find(s.owner());
        db.update("insert into consumed_tokens values(?,?)",hash,s.sid());
        return issue(u,s.sid(),p,null);
    }
    @PostMapping("/auth/logout")
    Map<String,Boolean> logout(@CookieValue(value="quest_refresh",defaultValue="")String raw,@RequestHeader("X-Account-Id")UUID owner,HttpServletResponse p){
        db.update("delete from sessions where refresh_hash=? and user_id=?",digest(raw),owner);
        cookie(p,"");return Map.of("ok",true);
    }
    @Transactional @PatchMapping("/me")
    Map<String,User> update(@RequestBody Profile edit){
        String nickname=profile(edit.nickname(),edit.avatar());
        UUID id=who().user().id();
        db.update("""
           update users set nickname_status='PENDING',review_version=review_version+1,
                            review_reason='',submitted_at=now(),nickname=?
            where id=? and nickname<>?
           """,nickname,id,nickname);
        db.update("update users set avatar=?,sync_enabled=? where id=?",edit.avatar(),edit.syncEnabled(),id);
        return Map.of("user",find(id));
    }
    @GetMapping("/sessions")
    Object sessions(){
        return Map.of("sessions",db.queryForList("""
            select id,id=? as "current",created_at as "createdAt",last_seen as "lastSeen",device
            from sessions where user_id=? and expires_at>now() order by created_at desc
            """,who().sid(),who().user().id()));
    }
    @DeleteMapping("/sessions/{id}")
    Object revoke(@PathVariable UUID id){
        check(!id.equals(who().sid()),400,"当前设备请使用退出登录");
        db.update("delete from sessions where user_id=? and id=?",who().user().id(),id);
        return Map.of("ok",true);
    }
}
@RestControllerAdvice
class Errors {
    @ExceptionHandler(Accounts.Problem.class)
    ResponseEntity<?> problem(Accounts.Problem ex){return ResponseEntity.status(ex.status).body(Map.of("message",ex.getMessage()));}
}
