package com.fashionshop.platform.logging;

import static org.assertj.core.api.Assertions.assertThat;

import java.lang.reflect.AccessibleObject;
import java.lang.reflect.Method;
import java.util.concurrent.atomic.AtomicReference;
import org.aopalliance.intercept.MethodInvocation;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageProperties;

class RabbitCorrelationTest {

    @AfterEach
    void clear() {
        MDC.clear();
    }

    static Message message(String correlationId) {
        MessageProperties properties = new MessageProperties();
        if (correlationId != null) {
            properties.setHeader(Correlation.HEADER, correlationId);
        }
        return new Message(new byte[0], properties);
    }

    @Test
    void publisherStampsTheCurrentTraceIdWithoutOverwriting() {
        MDC.put(Correlation.MDC_KEY, "trace-12345678");

        Message fresh = RabbitCorrelation.stampHeader().postProcessMessage(message(null));
        Message stamped = RabbitCorrelation.stampHeader().postProcessMessage(message("outbox-trace-1"));

        assertThat((String) fresh.getMessageProperties().getHeader(Correlation.HEADER))
                .isEqualTo("trace-12345678");
        assertThat((String) stamped.getMessageProperties().getHeader(Correlation.HEADER))
                .isEqualTo("outbox-trace-1");
    }

    @Test
    void listenerRunsWithTheMessageTraceIdAndCleansUp() throws Throwable {
        AtomicReference<String> seen = new AtomicReference<>();

        RabbitCorrelation.listenerAdvice().invoke(invocation(seen, new Object(), message("trace-12345678")));

        assertThat(seen.get()).isEqualTo("trace-12345678");
        assertThat(MDC.get(Correlation.MDC_KEY)).isNull();
    }

    @Test
    void listenerWithoutHeaderGetsAFreshTraceId() throws Throwable {
        AtomicReference<String> seen = new AtomicReference<>();

        RabbitCorrelation.listenerAdvice().invoke(invocation(seen, new Object(), message(null)));

        assertThat(seen.get()).matches("[0-9a-f]{32}");
    }

    static MethodInvocation invocation(AtomicReference<String> seen, Object... arguments) {
        return new MethodInvocation() {
            @Override
            public Object proceed() {
                seen.set(MDC.get(Correlation.MDC_KEY));
                return null;
            }

            @Override
            public Object[] getArguments() {
                return arguments;
            }

            @Override
            public Method getMethod() {
                return null;
            }

            @Override
            public Object getThis() {
                return null;
            }

            @Override
            public AccessibleObject getStaticPart() {
                return null;
            }
        };
    }
}
