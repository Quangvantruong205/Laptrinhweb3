package com.fashionshop.platform.autoconfigure;

import com.fashionshop.platform.security.CurrentUserArgumentResolver;
import com.fashionshop.platform.security.JwtSupport;
import com.fashionshop.platform.security.PlatformSecurityProperties;
import com.fashionshop.platform.security.ProblemDetailSecurityHandler;
import com.fashionshop.platform.security.SecurityExceptionHandler;
import com.fashionshop.platform.security.UserMdcFilter;
import com.fashionshop.platform.security.servicetoken.ServiceTokenAuthentication;
import com.fashionshop.platform.security.servicetoken.ServiceTokenAuthenticationFilter;
import com.fashionshop.platform.security.servicetoken.ServiceTokenIssuer;
import com.fashionshop.platform.security.servicetoken.ServiceTokenVerifier;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.DispatcherType;
import java.time.Clock;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication.Type;
import org.springframework.boot.autoconfigure.security.oauth2.resource.servlet.OAuth2ResourceServerAutoConfiguration;
import org.springframework.boot.autoconfigure.security.servlet.SecurityAutoConfiguration;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.annotation.web.configurers.AuthorizeHttpRequestsConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AnonymousAuthenticationFilter;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Hai chuỗi bảo mật: /internal/** chỉ nhận service token; các đường dẫn khác cần JWT người dùng, trừ health và
 * public-paths; /api/v1/admin/** cần quyền ADMIN. Service muốn thay một chuỗi thì khai báo bean cùng tên.
 */
@AutoConfiguration(
        before = {
            SecurityAutoConfiguration.class,
            UserDetailsServiceAutoConfiguration.class,
            OAuth2ResourceServerAutoConfiguration.class
        },
        beforeName =
                "org.springframework.boot.actuate.autoconfigure.security.servlet.ManagementWebSecurityAutoConfiguration")
@ConditionalOnWebApplication(type = Type.SERVLET)
@ConditionalOnClass({SecurityFilterChain.class, JwtDecoder.class, BearerTokenAuthenticationFilter.class})
@EnableConfigurationProperties(PlatformSecurityProperties.class)
@EnableWebSecurity
@EnableMethodSecurity
public class PlatformSecurityAutoConfiguration {

    private static final Logger log = LoggerFactory.getLogger(PlatformSecurityAutoConfiguration.class);

    @Bean
    @ConditionalOnMissingBean
    JwtDecoder jwtDecoder(PlatformSecurityProperties properties) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withPublicKey(
                        JwtSupport.readPublicKey(properties.jwt().publicKeyLocation()))
                .signatureAlgorithm(SignatureAlgorithm.RS256)
                .build();
        decoder.setJwtValidator(JwtSupport.userTokenValidator(properties.jwt().issuer()));
        return decoder;
    }

    @Bean
    @ConditionalOnMissingBean
    ProblemDetailSecurityHandler problemDetailSecurityHandler(ObjectMapper objectMapper) {
        return new ProblemDetailSecurityHandler(objectMapper);
    }

    @Bean
    SecurityExceptionHandler securityExceptionHandler() {
        return new SecurityExceptionHandler();
    }

    @Bean
    @ConditionalOnMissingBean
    ServiceTokenVerifier serviceTokenVerifier(
            PlatformSecurityProperties properties,
            Clock clock,
            @Value("${spring.application.name}") String serviceName) {
        ServiceTokenVerifier verifier =
                new ServiceTokenVerifier(serviceName, properties.serviceToken().trustedCallers(), clock);
        log.info("Internal API callers trusted by {}: {}", serviceName, verifier.trustedCallers());
        return verifier;
    }

    @Bean
    @ConditionalOnMissingBean
    ServiceTokenIssuer serviceTokenIssuer(
            PlatformSecurityProperties properties,
            Clock clock,
            @Value("${spring.application.name}") String serviceName) {
        return new ServiceTokenIssuer(
                serviceName,
                properties.serviceToken().secret(),
                properties.serviceToken().ttl(),
                clock);
    }

    @Bean
    @Order(1)
    @ConditionalOnMissingBean(name = "internalSecurityFilterChain")
    SecurityFilterChain internalSecurityFilterChain(
            HttpSecurity http, ServiceTokenVerifier verifier, ProblemDetailSecurityHandler problemHandler)
            throws Exception {
        statelessApi(http, problemHandler)
                .securityMatcher("/internal/**")
                .addFilterBefore(
                        new ServiceTokenAuthenticationFilter(verifier, problemHandler),
                        AnonymousAuthenticationFilter.class)
                .addFilterAfter(new UserMdcFilter(), ServiceTokenAuthenticationFilter.class)
                .authorizeHttpRequests(auth -> auth.anyRequest().hasRole(ServiceTokenAuthentication.ROLE));
        return http.build();
    }

    @Bean
    @Order(2)
    @ConditionalOnMissingBean(name = "apiSecurityFilterChain")
    SecurityFilterChain apiSecurityFilterChain(
            HttpSecurity http, PlatformSecurityProperties properties, ProblemDetailSecurityHandler problemHandler)
            throws Exception {
        statelessApi(http, problemHandler)
                .authorizeHttpRequests(auth -> {
                    auth.dispatcherTypeMatchers(DispatcherType.ERROR).permitAll();
                    auth.requestMatchers("/actuator/health/**", "/actuator/info")
                            .permitAll();
                    permitPublicPaths(auth, properties.publicPaths());
                    auth.requestMatchers("/api/v1/admin/**").hasRole("ADMIN");
                    auth.anyRequest().authenticated();
                })
                .oauth2ResourceServer(oauth2 -> oauth2.jwt(
                                jwt -> jwt.jwtAuthenticationConverter(JwtSupport.authenticationConverter()))
                        .authenticationEntryPoint(problemHandler)
                        .accessDeniedHandler(problemHandler))
                .addFilterAfter(new UserMdcFilter(), BearerTokenAuthenticationFilter.class);
        return http.build();
    }

    @Configuration(proxyBeanMethods = false)
    @ConditionalOnClass(WebMvcConfigurer.class)
    static class CurrentUserMvcConfiguration implements WebMvcConfigurer {

        @Override
        public void addArgumentResolvers(List<HandlerMethodArgumentResolver> resolvers) {
            resolvers.add(new CurrentUserArgumentResolver());
        }
    }

    private static HttpSecurity statelessApi(HttpSecurity http, ProblemDetailSecurityHandler problemHandler)
            throws Exception {
        return http.csrf(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(exceptions ->
                        exceptions.authenticationEntryPoint(problemHandler).accessDeniedHandler(problemHandler));
    }

    private static void permitPublicPaths(
            AuthorizeHttpRequestsConfigurer<HttpSecurity>.AuthorizationManagerRequestMatcherRegistry auth,
            List<String> publicPaths) {
        for (String entry : publicPaths) {
            String[] parts = entry.trim().split("\\s+", 2);
            if (parts.length == 2) {
                auth.requestMatchers(HttpMethod.valueOf(parts[0].toUpperCase()), parts[1])
                        .permitAll();
            } else {
                auth.requestMatchers(parts[0]).permitAll();
            }
        }
    }
}
