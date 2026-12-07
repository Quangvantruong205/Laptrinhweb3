package com.fashionshop.platform.autoconfigure;

import com.fashionshop.platform.logging.CorrelationFeignInterceptor;
import com.fashionshop.platform.security.servicetoken.ServiceTokenFeignInterceptor;
import com.fashionshop.platform.security.servicetoken.ServiceTokenIssuer;
import feign.RequestInterceptor;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@AutoConfiguration(after = PlatformSecurityAutoConfiguration.class)
@ConditionalOnClass(RequestInterceptor.class)
public class PlatformFeignAutoConfiguration {

    @Bean
    CorrelationFeignInterceptor correlationFeignInterceptor() {
        return new CorrelationFeignInterceptor();
    }

    @Configuration(proxyBeanMethods = false)
    @ConditionalOnBean(ServiceTokenIssuer.class)
    static class ServiceTokenConfiguration {

        @Bean
        ServiceTokenFeignInterceptor serviceTokenFeignInterceptor(ServiceTokenIssuer issuer) {
            return new ServiceTokenFeignInterceptor(issuer);
        }
    }
}
