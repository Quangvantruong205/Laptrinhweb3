package com.fashionshop.platform.test;

import com.fashionshop.platform.autoconfigure.PlatformEnvironmentPostProcessor;
import java.util.Map;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;
import org.springframework.core.env.MutablePropertySources;

/** Mặc định cho mọi test: đè giá trị mặc định của platform nhưng thua application.yml và thuộc tính của test. */
public class TestDefaultsEnvironmentPostProcessor implements EnvironmentPostProcessor, Ordered {

    static final String PROPERTY_SOURCE_NAME = "fashionTestDefaults";

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        MapPropertySource defaults = new MapPropertySource(
                PROPERTY_SOURCE_NAME,
                Map.of(
                        // Không đăng ký vào Eureka trên máy dev, nếu không gateway sẽ chuyển request thật vào test
                        "eureka.client.enabled",
                        "false",
                        // CI không có cặp khoá PEM
                        "fashion.security.jwt.public-key-location",
                        TestKeys.PUBLIC_KEY_LOCATION,
                        "fashion.auth.jwt.private-key-location",
                        TestKeys.PRIVATE_KEY_LOCATION));
        MutablePropertySources sources = environment.getPropertySources();
        if (sources.contains(PlatformEnvironmentPostProcessor.PROPERTY_SOURCE_NAME)) {
            sources.addBefore(PlatformEnvironmentPostProcessor.PROPERTY_SOURCE_NAME, defaults);
        } else {
            sources.addLast(defaults);
        }
    }

    @Override
    public int getOrder() {
        return Ordered.LOWEST_PRECEDENCE;
    }
}
