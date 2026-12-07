package com.fashionshop.platform.logging;

import java.util.UUID;
import java.util.regex.Pattern;
import org.slf4j.MDC;

public final class Correlation {

    public static final String HEADER = "X-Correlation-Id";
    public static final String MDC_KEY = "traceId";
    public static final String USER_MDC_KEY = "userId";

    // Id từ bên ngoài sẽ vào mọi dòng log nên chỉ nhận ký tự an toàn và độ dài có giới hạn
    private static final Pattern VALID_ID = Pattern.compile("[A-Za-z0-9._-]{8,64}");

    private Correlation() {}

    public static String currentId() {
        return MDC.get(MDC_KEY);
    }

    public static String newId() {
        return UUID.randomUUID().toString().replace("-", "");
    }

    public static String acceptOrCreate(String candidate) {
        return candidate != null && VALID_ID.matcher(candidate).matches() ? candidate : newId();
    }
}
