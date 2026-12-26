package quest;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import static quest.Accounts.*;

// Only authenticated judge nodes can claim or decide a job. The entertainment
// score endpoint never writes this table. week and points are server-owned.
@RestController
class Ranked {
    final JdbcTemplate db;
    final String secret;
    Ranked(JdbcTemplate db,@Value("${QUEST_JUDGE_KEY:}")String secret){this.db=db;this.secret=secret;}
    record Submission(UUID id,Integer problem,String lang,String source){}
    record Action(String worker,UUID id,UUID lease,String verdict){}
    static final Set<String> FINAL=Set.of("AC","WA","CE","RE","TLE","MLE","OLE","ERR");
    static final String PUBLIC="""
      select id,problem,lang,state,worker,submitted_at as "submittedAt",
      round(extract(epoch from (finished_at-submitted_at))*1000) as "totalMs",
      round(extract(epoch from (started_at-submitted_at))*1000) as "waitMs"
      from ranked_jobs where user_id=?
      """;
    Object view(UUID user,UUID job){
        var rows=db.queryForList(PUBLIC+" and id=?",user,job);
        check(!rows.isEmpty(),404,"找不到这份提交");
        return rows.getFirst();
    }
    int nodes(){return db.queryForObject("select count(*) from judge_nodes where seen_at>now()-interval '18 seconds'",Integer.class);}
    @Transactional @PostMapping("/api/ranked")
    Object submit(@RequestBody Submission data){
        UUID uid=who().user().id();
        check(data.id()!=null&&data.problem()!=null&&data.problem()>=0&&data.problem()<6&&("py".equals(data.lang())||"cpp".equals(data.lang()))&&
            data.source()!=null&&!data.source().isBlank()&&data.source().length()<=50000&&data.source().indexOf(0)<0,400,"请检查题号、语言与源码");
        // Serialize only admissions. Otherwise simultaneous accounts could all
        // observe the same last free slot. Claim/finish never take this lock.
        db.execute("select pg_advisory_xact_lock(849294001)");
        if(db.queryForObject("select exists(select 1 from ranked_jobs where id=?)",Boolean.class,data.id()))return view(uid,data.id());
        check(nodes()>0,503,"判题节点暂时离线，请稍后再提交");
        check(db.queryForObject("select count(*) from ranked_jobs where user_id=? and finished_at is null",Integer.class,uid)<3,429,"已有 3 份复判，等任一份完成后再试");
        check(db.queryForObject("select count(*) from ranked_jobs where user_id=? and submitted_at>now()-interval '1 minute'",Integer.class,uid)<6,429,"每分钟最多提交 6 次，请稍后再试");
        check(db.queryForObject("select count(*) from ranked_jobs where finished_at is null",Integer.class)<100,429,"队列已满，请稍后再试");
        db.update("insert into ranked_jobs(id,user_id,week,problem,lang,source) values(?,?,?,?,?,?)",
            data.id(),uid,QuestApi.week(),data.problem(),data.lang(),data.source());
        return view(uid,data.id());
    }
    @GetMapping("/api/ranked/{id}") Object status(@PathVariable UUID id){return view(who().user().id(),id);}
    @GetMapping("/api/ranked") Object overview(){
        UUID uid=who().user().id();
        var week=QuestApi.week();
        var wins=db.queryForList("select distinct problem from ranked_jobs where week=? and user_id=? and state='AC' order by 1",Integer.class,week,uid);
        var leaders=db.queryForList("""
            with solved as (select user_id,problem,min(submitted_at) first_ac from ranked_jobs
                 where week=? and state='AC' group by user_id,problem),
            ranked as (select user_id,sum(100+50*(problem/2)) points,count(*) solved,max(first_ac) reached
                 from solved group by user_id)
            select u.id as "userId",coalesce(u.public_name,'玩家'||left(replace(u.id::text,'-',''),8)) as nickname,
                u.avatar,case when u.avatar_png is not null then '/api/avatar/'||u.id||'?v='||u.review_version end as "avatarUrl",
                points,solved from ranked join users u on u.id=user_id where not u.blocked and not u.hidden
                order by points desc,reached,user_id limit 50
            """,week);
        return Map.of("nodes",nodes(),"week",week,"wins",wins,"leaders",leaders,
            "jobs",db.queryForList(PUBLIC+" order by submitted_at desc limit 15",uid));
    }
    private void authenticate(String token,Action a){
        check(secret.length()>=32&&MessageDigest.isEqual(token.getBytes(StandardCharsets.UTF_8),secret.getBytes(StandardCharsets.UTF_8)),403,"节点未认证");
        check(a.worker()!=null&&a.worker().matches("[A-Za-z0-9_-]{1,40}"),400,"无效节点名");
    }
    @Transactional @PostMapping("/internal/judge/{operation}")
    Object work(@RequestHeader("X-Judge-Key") String token,@PathVariable String operation,@RequestBody Action a){
        authenticate(token,a);
        db.update("""
            insert into judge_nodes values(?,now()) on conflict(name) do update set seen_at=now()
            where judge_nodes.seen_at<now()-interval '4 seconds'
            """,a.worker());
        if(operation.equals("claim")){
            db.update("""
                update ranked_jobs set state='ERR',source=null,finished_at=now(),lease=null,lease_until=null
                where finished_at is null and ((lease_until<=now() and attempts>=3) or submitted_at<now()-interval '15 minutes')
                """);
            var jobs=db.queryForList("""
                with next as (select id from ranked_jobs where finished_at is null
                    and (state='QUEUED' or lease_until<=now())
                    order by submitted_at limit 1 for update skip locked)
                update ranked_jobs j set worker=?,state='RUNNING',lease=?,lease_until=now()+interval '30 seconds',
                   started_at=clock_timestamp(),attempts=attempts+1
                from next where j.id=next.id returning j.id,j.lease,j.lang,j.problem,j.source,j.week,j.user_id as "cacheOwner"
                """,a.worker(),UUID.randomUUID());
            return jobs.isEmpty()?Map.of():jobs.getFirst();
        }
        String match=" where id=? and lease=? and worker=? and state='RUNNING' and lease_until>now()";
        if(operation.equals("beat")){
            return Map.of("ok",db.update("update ranked_jobs set lease_until=now()+interval '30 seconds'"+match,a.id(),a.lease(),a.worker())==1);
        }
        check(operation.equals("finish")&&a.verdict()!=null&&FINAL.contains(a.verdict()),400,"不支持此操作");
        int rows=db.update("""
            update ranked_jobs set state=?,finished_at=clock_timestamp(),source=null,lease=null,lease_until=null
            """+match,a.verdict(),a.id(),a.lease(),a.worker());
        return Map.of("ok",rows==1);
    }
}
