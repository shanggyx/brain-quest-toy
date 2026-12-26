package quest;

import java.io.*;
import java.nio.file.*;
import java.security.MessageDigest;
import java.util.*;
import java.util.regex.*;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.*;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.http.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AnonymousAuthenticationFilter;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.config.annotation.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.*;
import jakarta.servlet.http.*;

@SpringBootApplication(exclude=UserDetailsServiceAutoConfiguration.class)
@RestController
public class Application implements WebMvcConfigurer {
    public static void main(String[] args) {SpringApplication.run(Application.class,args);}
    @Value("${site.origin}") String origin;
    static final String CSP="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; "+
        "img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'";
    @Bean Argon2PasswordEncoder passwords(){return new Argon2PasswordEncoder(16,32,1,19456,2);}
    @Bean SecurityFilterChain security(HttpSecurity http,Accounts accounts) throws Exception {
        return http.sessionManagement(s->s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
          .csrf(c->c.disable()) // Mutations require exact Origin plus a custom header, including cookie refresh.
          .headers(h->h.contentSecurityPolicy(c->c.policyDirectives(CSP)))
          .authorizeHttpRequests(r->r.requestMatchers("/api/admin","/api/admin/**").hasRole("ADMIN")
            .requestMatchers("/api/auth/**","/api/health","/api/leaderboard","/api/avatar/**").permitAll()
            .requestMatchers("/api/**").authenticated().anyRequest().permitAll())
          .exceptionHandling(e->e.authenticationEntryPoint((q,p,x)->p.sendError(401))
            .accessDeniedHandler((q,p,x)->p.sendError(403)))
          .addFilterBefore(new OncePerRequestFilter(){
             record Window(long minute,int hits){}
             final Map<String,Window> windows=new ConcurrentHashMap<>();
             boolean limited(String key,int max){
                 long minute=System.currentTimeMillis()/60000;
                 if(windows.size()>2048)windows.values().removeIf(w->w.minute()!=minute);
                 return windows.compute(key,(k,w)->new Window(minute,w==null||w.minute()!=minute?1:w.hits()+1)).hits()>max;
             }
             protected void doFilterInternal(HttpServletRequest q,HttpServletResponse p,FilterChain chain) throws ServletException,IOException{
                String uri=q.getRequestURI();
                if(uri.startsWith("/internal/judge/")){
                    long size=q.getContentLengthLong();
                    if(size<0||size>1024){p.sendError(413);return;}
                    p.setHeader("Cache-Control","no-store");
                }
                if(uri.startsWith("/api/")){
                    p.setHeader("Cache-Control","no-store");
                    if(!q.getMethod().equals("GET")){
                        if(!"1".equals(q.getHeader("X-Quest"))||!origin.equals(q.getHeader("Origin"))){
                            p.sendError(403);return;
                        }
                        long bytes=q.getContentLengthLong();
                        if(bytes<0||bytes>(uri.startsWith("/api/saves/")?2200000:uri.equals("/api/profile/avatar")?760000:uri.equals("/api/ranked")?310000:8192)){p.sendError(413);return;}
                    }
                    boolean login=uri.equals("/api/auth/login")||uri.equals("/api/auth/register")||
                        uri.startsWith("/api/auth/reset")||uri.startsWith("/api/email/");
                    if(limited(q.getRemoteAddr()+(login?":auth":":api"),login?30:900)){p.sendError(429);return;}
                    if(!uri.startsWith("/api/auth/")&&q.getHeader("Authorization")!=null&&!accounts.authorize(q)){
                        p.sendError(401);return;
                    }
                }
                chain.doFilter(q,p);
             }
          },AnonymousAuthenticationFilter.class).build();
    }
    public void addResourceHandlers(ResourceHandlerRegistry r) {
        for(String s:List.of("game","runtime","public")){
            String dir=Path.of(s.equals("public")?"public":"../"+s).toAbsolutePath().normalize().toUri().toString();
            r.addResourceHandler("/"+s+"/*.js","/"+s+"/*.css","/"+s+"/*.mp3")
             .addResourceLocations(dir).setCacheControl(CacheControl.noCache());
        }
    }
    private final String worker,homepage;
    Application(ObjectMapper json) throws Exception{
        Map<String,String> manifest=new TreeMap<>();
        for(String file:List.of("cpp.js","py.js","std-pch.js","quests.js")){
            Path path=Path.of("../runtime",file);
            if(Files.exists(path))manifest.put("/runtime/"+file,HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(Files.readAllBytes(path))));
        }
        worker=Files.readString(Path.of("public/sw.js")).replace("__RUNTIME_MAP__",json.writeValueAsString(manifest));
        String game=Files.readString(Path.of("../game/index.html"));
        StringBuilder scripts=new StringBuilder();
        Matcher m=Pattern.compile("<script src=\"([.\\w/-]+)\"></script>").matcher(game);
        while(m.find()){
            String src=m.group(1);
            scripts.append(src.startsWith("../")?src.substring(2):"/game/"+src).append(" ");
        }
        homepage=game.substring(0,game.indexOf("<script")).replace("href=\"","href=\"/game/")
            .replace("</head>","<link rel=\"stylesheet\" href=\"/public/portal.css\"></head>")
            + "<div id=\"site-loading\">正在加载游戏…</div><script src=\"/public/cloud.js\"></script>"
            + "<link rel=\"stylesheet\" href=\"/public/ranked.css\"><script src=\"/public/ranked.js\"></script>"
            + "<script src=\"/public/portal.js\"></script><script src=\"/public/site.js\" data-scripts=\""+scripts.toString().trim()+"\"></script></body></html>";
    }
    @GetMapping(value={"/","/index.html"},produces="text/html;charset=UTF-8") String index(){return homepage;}
    @GetMapping(value="/sw.js",produces="application/javascript;charset=UTF-8") String worker(){return worker;}
}
