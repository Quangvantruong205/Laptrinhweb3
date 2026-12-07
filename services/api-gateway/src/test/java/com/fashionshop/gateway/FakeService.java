package com.fashionshop.gateway;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.OutputStream;
import java.io.UncheckedIOException;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

final class FakeService {

    private static final ObjectMapper JSON = new ObjectMapper();

    private final HttpServer server;

    private FakeService(HttpServer server) {
        this.server = server;
    }

    static FakeService start(String name) {
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            server.createContext("/", exchange -> {
                exchange.getRequestBody().readAllBytes();
                Map<String, Object> echo = new LinkedHashMap<>();
                echo.put("service", name);
                echo.put("method", exchange.getRequestMethod());
                echo.put("path", exchange.getRequestURI().getPath());
                echo.put("userId", exchange.getRequestHeaders().getFirst("X-User-Id"));
                echo.put("roles", exchange.getRequestHeaders().getFirst("X-User-Roles"));
                echo.put("correlationId", exchange.getRequestHeaders().getFirst("X-Correlation-Id"));
                echo.put("authorization", exchange.getRequestHeaders().containsKey("Authorization"));
                byte[] body = JSON.writeValueAsBytes(echo);
                exchange.getResponseHeaders().set("Content-Type", "application/json");
                exchange.getResponseHeaders().set("X-Correlation-Id", (String) echo.get("correlationId"));
                exchange.getResponseHeaders().put("Vary", List.of("Origin", "Access-Control-Request-Method"));
                exchange.sendResponseHeaders(200, body.length);
                try (OutputStream out = exchange.getResponseBody()) {
                    out.write(body);
                }
            });
            server.start();
            return new FakeService(server);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    static String stoppedInstanceUri() {
        try (ServerSocket socket = new ServerSocket(0)) {
            return "http://127.0.0.1:" + socket.getLocalPort();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    String uri() {
        return "http://127.0.0.1:" + server.getAddress().getPort();
    }

    void stop() {
        server.stop(0);
    }
}
