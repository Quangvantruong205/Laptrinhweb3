package com.fashionshop.platform.test;

import com.fashionshop.platform.security.servicetoken.ServiceTokenIssuer;
import java.time.Clock;
import java.time.Duration;
import org.springframework.test.web.servlet.ResultMatcher;

public final class TestSecurity {

    public static final String SERVICE_SECRET = "platform-test-service-secret-0123456789";

    private TestSecurity() {}

    public static String serviceToken(String caller, String audience) {
        return new ServiceTokenIssuer(caller, SERVICE_SECRET, Duration.ofMinutes(1), Clock.systemUTC())
                .issue(audience, null);
    }

    /** Request đã qua lớp bảo mật, bất kể handler trả gì (chưa có endpoint thì 404). */
    public static ResultMatcher passedSecurity() {
        return result -> {
            int status = result.getResponse().getStatus();
            if (status == 401 || status == 403) {
                throw new AssertionError("Expected the request to pass security but got " + status + " for "
                        + result.getRequest().getMethod() + " "
                        + result.getRequest().getRequestURI());
            }
        };
    }
}
