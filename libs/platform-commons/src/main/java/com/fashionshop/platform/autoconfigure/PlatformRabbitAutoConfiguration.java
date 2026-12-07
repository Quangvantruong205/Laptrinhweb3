package com.fashionshop.platform.autoconfigure;

import com.fashionshop.platform.logging.RabbitCorrelation;
import java.util.ArrayList;
import java.util.List;
import org.aopalliance.aop.Advice;
import org.springframework.amqp.rabbit.config.AbstractRabbitListenerContainerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.amqp.RabbitTemplateCustomizer;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.context.annotation.Bean;

@AutoConfiguration
@ConditionalOnClass(RabbitTemplate.class)
public class PlatformRabbitAutoConfiguration {

    @Bean
    RabbitTemplateCustomizer correlationRabbitTemplateCustomizer() {
        return template -> template.addBeforePublishPostProcessors(RabbitCorrelation.stampHeader());
    }

    @Bean
    static BeanPostProcessor correlationListenerAdvicePostProcessor() {
        return new BeanPostProcessor() {
            @Override
            public Object postProcessAfterInitialization(Object bean, String beanName) {
                if (bean instanceof AbstractRabbitListenerContainerFactory<?> factory) {
                    // Đứng đầu chuỗi để log khi thử lại và khi chuyển sang DLQ có traceId của message
                    List<Advice> chain = new ArrayList<>();
                    chain.add(RabbitCorrelation.listenerAdvice());
                    if (factory.getAdviceChain() != null) {
                        chain.addAll(List.of(factory.getAdviceChain()));
                    }
                    factory.setAdviceChain(chain.toArray(Advice[]::new));
                }
                return bean;
            }
        };
    }
}
