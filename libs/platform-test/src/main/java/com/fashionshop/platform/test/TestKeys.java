package com.fashionshop.platform.test;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.NoSuchAlgorithmException;
import java.util.Base64;
import java.util.Locale;

// Chỉ dùng JDK để service không có Spring Security (notification-worker) cũng dùng được
final class TestKeys {

    static final KeyPair KEYS = generate();
    static final String PUBLIC_KEY_LOCATION =
            writePem("PUBLIC KEY", KEYS.getPublic().getEncoded());
    static final String PRIVATE_KEY_LOCATION =
            writePem("PRIVATE KEY", KEYS.getPrivate().getEncoded());

    private TestKeys() {}

    private static KeyPair generate() {
        try {
            KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
            generator.initialize(2048);
            return generator.generateKeyPair();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static String writePem(String type, byte[] der) {
        try {
            Path file = Files.createTempFile(
                    "test-jwt-" + type.toLowerCase(Locale.ROOT).replace(' ', '-'), ".pem");
            file.toFile().deleteOnExit();
            String body = Base64.getMimeEncoder(64, "\n".getBytes(StandardCharsets.US_ASCII))
                    .encodeToString(der);
            Files.writeString(file, "-----BEGIN " + type + "-----\n" + body + "\n-----END " + type + "-----\n");
            return file.toUri().toString();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
