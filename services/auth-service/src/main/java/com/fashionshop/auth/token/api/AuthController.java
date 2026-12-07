package com.fashionshop.auth.token.api;

import com.fashionshop.auth.token.application.AuthService;
import com.fashionshop.platform.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
class AuthController {

    private final AuthService auth;

    AuthController(AuthService auth) {
        this.auth = auth;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return AuthResponse.of(auth.register(request.email(), request.password(), request.fullName(), request.phone()));
    }

    @PostMapping("/login")
    AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return AuthResponse.of(auth.login(request.email(), request.password()));
    }

    @PostMapping("/refresh")
    AuthResponse refresh(@Valid @RequestBody RefreshTokenRequest request) {
        return AuthResponse.of(auth.refresh(request.refreshToken()));
    }

    /** Luôn trả 204, kể cả khi phiên đã kết thúc trước đó. */
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void logout(CurrentUser user, @Valid @RequestBody RefreshTokenRequest request) {
        auth.logout(user.id(), request.refreshToken());
    }
}
