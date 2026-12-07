package com.fashionshop.platform.test;

import org.testcontainers.utility.DockerImageName;

// Giữ cùng phiên bản với infrastructure/docker/docker-compose.yml
final class TestImages {

    static final DockerImageName MYSQL = DockerImageName.parse("mysql:8.4");
    static final DockerImageName REDIS = DockerImageName.parse("redis:7.4-alpine");
    static final DockerImageName RABBITMQ = DockerImageName.parse("rabbitmq:4.4-management-alpine");

    private TestImages() {}
}
