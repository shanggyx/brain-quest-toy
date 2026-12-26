package quest;

import static quest.Accounts.*;
import java.time.*;
import java.util.*;
import java.util.regex.Pattern;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
class QuestApi {
    private final JdbcTemplate db;
    private final ObjectMapper json;
    QuestApi(JdbcTemplate db,ObjectMapper json){this.db=db;this.json=json;}

    @GetMapping("/health") Object health(){return Map.of("ok",db.queryForObject("select 1",Integer.class)==1);}
    static UUID owner(int slot){
        check(slot>=1&&slot<=6,400,"请选择 1 至 6 号存档");
        check(who().user().syncEnabled(),403,"请先在账号中开启同步");
        return who().user().id();
    }
    record Snapshot(long version,JsonNode data){}
    @GetMapping("/saves/{slot}") Snapshot load(@PathVariable int slot)throws JsonProcessingException{
        var rows=db.queryForList("select version,data::text from saves where user_id=? and slot=?",owner(slot),slot);
        if(rows.isEmpty())return new Snapshot(0,null);
        return new Snapshot((Long)rows.getFirst().get("version"),json.readTree((String)rows.getFirst().get("data")));
    }
    static final Pattern fields=Pattern.compile("best|legacy-score|hero|level|mode|mix|banks|route|stage-order|suspended-quizzes|wrong|wrong-stages|records|run-v1|music|acm-lang|acm-reference-lang|acm-show-tags|acm-pass|last-stage-question|desk-layout|plan-[012]-[0123]{0,4}|code-(?:\\d+|q-[\\w-]+)-(?:py|cpp)");
    @PutMapping("/saves/{slot}") Object save(@PathVariable int slot,@RequestBody Snapshot s)throws JsonProcessingException{
        UUID user=owner(slot);
        check(s.version()>=0&&s.data()!=null&&s.data().isObject(),400,"存档格式错误");
        s.data().fieldNames().forEachRemaining(k->check(fields.matcher(k).matches(),400,"未知存档字段"));
        String data=json.writeValueAsString(s.data());
        check(data.getBytes(java.nio.charset.StandardCharsets.UTF_8).length<=2097152,413,"单档不得超过 2 MiB");
        int changed=s.version()==0?
            db.update("insert into saves(user_id,slot,version,data) values (?,?,1,?::jsonb) on conflict do nothing",user,slot,data):
            db.update("update saves set version=version+1,data=?::jsonb,updated_at=now() where user_id=? and slot=? and version=?",data,user,slot,s.version());
        check(changed==1,409,"另一设备已有更新");
        return Map.of("version",s.version()+1);
    }
    static LocalDate week(){return LocalDate.now(ZoneId.of("Asia/Shanghai")).with(DayOfWeek.MONDAY);}
    record Score(int score,int elapsed){}
    @PostMapping("/scores") Object score(@RequestBody Score s){
        check(s.score()>0&&s.score()<=100000&&s.elapsed()>=0&&s.elapsed()<=86400000,400,"成绩超出范围");
        int changed=db.update("""
           insert into scores(user_id,week,score,elapsed) values(?,?,?,?)
           on conflict (user_id,week) do update set score=excluded.score,elapsed=excluded.elapsed,created_at=now()
           where excluded.score>scores.score or (excluded.score=scores.score and excluded.elapsed<scores.elapsed)
           """,who().user().id(),week(),s.score(),s.elapsed());
        return Map.of("updated",changed>0);
    }
    @GetMapping("/leaderboard") Object leaders(org.springframework.security.core.Authentication auth){
        UUID id=auth==null?null:who().user().id();
        var rows=db.queryForList("""
           with ranked as (
             select u.id as "userId",coalesce(u.public_name,'玩家'||left(replace(u.id::text,'-',''),8)) as nickname,
              u.avatar,case when u.avatar_png is not null then '/api/avatar/'||u.id||'?v='||u.review_version end as "avatarUrl",
              s.score,s.elapsed,s.created_at as "createdAt",
              row_number() over(order by s.score desc,s.elapsed,s.created_at,u.id) as rank
             from scores s join users u on u.id=s.user_id
             where s.week=? and not u.blocked and not u.hidden)
           select * from ranked where rank<=100 or "userId"=? order by rank
           """,week(),id);
        var result=new LinkedHashMap<String,Object>();
        result.put("entries",rows.stream().limit(100).toList());
        result.put("me",rows.stream().filter(r->r.get("userId").equals(id)).findFirst().orElse(null));
        return result;
    }
    @GetMapping("/admin") Object admin(@RequestParam(defaultValue="")String q){
        check(q.length()<=64,400,"关键词过长");
        return Map.of("stats",db.queryForMap("""
            select count(*) as users,count(*) filter(where blocked) as blocked,
             (select count(*) from scores) as scores,(select count(*) from saves) as saves from users
            """),"users",db.queryForList("""
            select id,username,nickname,role,blocked,hidden from users
            where strpos(username,lower(?))>0 or strpos(nickname,?)>0 order by created_at desc limit 100
            """,q,q));
    }
    record Moderation(Boolean blocked,Boolean hidden){}
    @Transactional @PatchMapping("/admin/users/{id}") Object edit(@PathVariable UUID id,@RequestBody Moderation m){
        check(m.blocked()!=null||m.hidden()!=null,400,"请选择操作");
        check(db.update("update users set blocked=coalesce(?,blocked),hidden=coalesce(?,hidden) where id=? and role='USER'",
            m.blocked(),m.hidden(),id)==1,400,"找不到用户或禁止修改管理员");
        if(Boolean.TRUE.equals(m.blocked()))db.update("delete from sessions where user_id=?",id);
        db.update("insert into admin_log(actor,target,action) values(?,?,?)",who().user().id(),id,m.toString());
        return Map.of("ok",true);
    }
}
