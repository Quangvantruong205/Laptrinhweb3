package com.fashionshop.platform.logging;

import java.util.Arrays;
import java.util.List;
import org.aopalliance.intercept.MethodInterceptor;
import org.aopalliance.intercept.MethodInvocation;
import org.slf4j.MDC;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessagePostProcessor;

public final class RabbitCorrelation {

    private RabbitCorrelation() {}

    public static MessagePostProcessor stampHeader() {
        return message -> {
            String id = Correlation.currentId();
            if (id != null && message.getMessageProperties().getHeader(Correlation.HEADER) == null) {
                message.getMessageProperties().setHeader(Correlation.HEADER, id);
            }
            return message;
        };
    }

    public static MethodInterceptor listenerAdvice() {
        return RabbitCorrelation::invokeWithTraceId;
    }

    private static Object invokeWithTraceId(MethodInvocation invocation) throws Throwable {
        MDC.put(Correlation.MDC_KEY, Correlation.acceptOrCreate(headerOf(invocation.getArguments())));
        try {
            return invocation.proceed();
        } finally {
            MDC.remove(Correlation.MDC_KEY);
        }
    }

    private static String headerOf(Object[] arguments) {
        return Arrays.stream(arguments)
                .map(argument -> argument instanceof List<?> batch && !batch.isEmpty() ? batch.get(0) : argument)
                .filter(Message.class::isInstance)
                .map(message -> ((Message) message).getMessageProperties().getHeader(Correlation.HEADER))
                .filter(String.class::isInstance)
                .map(String.class::cast)
                .findFirst()
                .orElse(null);
    }
}
