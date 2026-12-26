package quest;

import static quest.Accounts.*;
import java.util.*;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.security.*;
import javax.crypto.*;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import com.fasterxml.jackson.databind.ObjectMapper;

// This local mail transport never sends messages. Disabled for non-loopback configurations.
@RestController
@RequestMapping("/api")
class Recovery {
    private final org.springframework.jdbc.core.JdbcTemplate db;
    private final org.springframework.security.crypto.argon2.Argon2PasswordEncoder encoder;
    private final boolean tls;
    private final ObjectMapper json;
    private final SecureRandom random=new SecureRandom();
    private final Path mailbox;
    private final byte[] key;
    private static final Map<String,Boolean> OK=Map.of("ok",true);
    record Input(String email,String password,String code){}
    Recovery(org.springframework.jdbc.core.JdbcTemplate db,org.springframework.security.crypto.argon2.Argon2PasswordEncoder encoder,
        @Value("${site.origin}")String origin,ObjectMapper json,@Value("${site.secret}")String secret){
        this.db=db;this.encoder=encoder;this.tls=!origin.matches("http://(?:127\\.0\\.0\\.1|localhost|\\[::1\\]):[0-9]+");
        mailbox=Path.of(".local","mailbox-"+java.net.URI.create(origin).getPort());
        this.json=json;key=Base64.getDecoder().decode(secret);
    }
    String address(Input input){
        String addr=input.email()==null?"":input.email().strip().toLowerCase(Locale.ROOT);
        check(addr.length()<=254&&addr.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+"),400,"请输入有效邮箱");
        return addr;
    }
    String proof(UUID id,String kind,String email,String code){
        try{
            var mac=Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(key,"HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(("quest-email:"+id+":"+kind+":"+email+":"+code).getBytes(StandardCharsets.UTF_8)));
        }catch(GeneralSecurityException e){throw new IllegalStateException(e);}
    }
    void deliver(UUID id,String kind,String email) throws Exception {
        check(!tls,503,"尚未配置邮件服务");
        var code=String.format(Locale.ROOT,"%08d",random.nextInt(100000000));
        int changed=db.update("""
           insert into email_codes(user_id,purpose,email,proof) values(?,?,?,?)
           on conflict(user_id,purpose) do update set email=excluded.email,proof=excluded.proof,attempts=0,expires_at=excluded.expires_at
           where email_codes.expires_at<now()+interval '9 minutes'
           """,id,kind,email,proof(id,kind,email,code));
        if(changed==0)return;
        Files.createDirectories(mailbox);
        try(var files=Files.newDirectoryStream(mailbox,"*.json")){
            for(var f:files)try{
                if(f.getFileName().toString().matches("[0-9a-f-]{36}\\.json")&&
                Files.getLastModifiedTime(f).toInstant().isBefore(Instant.now().minusSeconds(600)))Files.deleteIfExists(f);
            }catch(AccessDeniedException|NoSuchFileException ignored){ /* a previous or concurrent test run */ }
        }
        Files.writeString(mailbox.resolve(UUID.randomUUID()+".json"),json.writeValueAsString(Map.of("email",email,"code",code,"kind",kind)),StandardOpenOption.CREATE_NEW);
    }
    String confirm(UUID id,String kind,String code){
        var rows=db.queryForList("""
            update email_codes set attempts=attempts+1 where user_id=? and purpose=? and expires_at>now() and attempts<5
            returning email,proof
            """,id,kind);
        check(!rows.isEmpty(),400,"验证码不正确或已过期");
        String email=(String)rows.getFirst().get("email");
        String actual=proof(id,kind,email,code);
        check(MessageDigest.isEqual(actual.getBytes(StandardCharsets.US_ASCII),rows.getFirst().get("proof").toString().getBytes(StandardCharsets.US_ASCII)),400,"验证码不正确或已过期");
        return email;
    }
    @GetMapping("/email") Object email(){
        return db.queryForMap("select email from users where id=?",who().user().id());
    }
    @Transactional(rollbackFor=Exception.class) @PostMapping("/email/start")
    Object start(@RequestBody Input input)throws Exception{
        UUID id=who().user().id();
        String hash=db.queryForObject("select password_hash from users where id=?",String.class,id);
        check(input.password()!=null&&encoder.matches(input.password(),hash),400,"原密码不正确");
        deliver(id,"bind",address(input));
        return OK;
    }
    @Transactional(noRollbackFor=Problem.class) @PostMapping("/email/verify")
    Object verify(@RequestBody Input input){
        UUID id=who().user().id();
        String email=confirm(id,"bind",input.code());
        try{db.update("update users set email=? where id=?",email,id);}
        catch(DuplicateKeyException ex){throw new Problem(409,"该邮箱已绑定其他账号");}
        db.update("delete from email_codes where user_id=?",id);
        return OK;
    }
    @Transactional(rollbackFor=Exception.class) @PostMapping("/auth/reset-request")
    Object request(@RequestBody Input input)throws Exception{
        check(!tls,503,"尚未配置邮件服务");
        String email=address(input);
        var ids=db.queryForList("select id from users where email=? and not blocked",UUID.class,email);
        if(!ids.isEmpty())deliver(ids.getFirst(),"reset",email);
        return OK;
    }
    @Transactional(noRollbackFor=Problem.class) @PostMapping("/auth/reset")
    Object reset(@RequestBody Input input){
        String email=address(input);
        var ids=db.queryForList("select id from users where email=? and not blocked",UUID.class,email);
        check(!ids.isEmpty(),400,"验证码不正确或已过期");
        UUID id=ids.getFirst();
        check(input.password()!=null&&input.password().length()>=10&&input.password().length()<=72&&!input.password().isBlank(),400,"新密码需 10 至 72 个字符");
        check(email.equals(confirm(id,"reset",input.code())),400,"邮箱已更改");
        db.update("update users set password_hash=? where id=?",encoder.encode(input.password()),id);
        db.update("delete from sessions where user_id=?",id);
        db.update("delete from email_codes where user_id=?",id);
        return OK;
    }
}
