package com.fashionshop.platform.logging;

import feign.RequestInterceptor;
import feign.RequestTemplate;

public class CorrelationFeignInterceptor implements RequestInterceptor {

    @Override
    public void apply(RequestTemplate template) {
        String id = Correlation.currentId();
        if (id != null) {
            template.header(Correlation.HEADER, id);
        }
    }
}
