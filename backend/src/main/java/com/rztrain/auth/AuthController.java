package com.rztrain.auth;

import com.rztrain.common.ApiException;
import com.rztrain.common.SessionUser;
import com.rztrain.common.SessionUserService;
import com.rztrain.user.UserEntity;
import com.rztrain.user.UserRepository;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final SessionUserService sessionUserService;

    public AuthController(UserRepository userRepository, SessionUserService sessionUserService) {
        this.userRepository = userRepository;
        this.sessionUserService = sessionUserService;
    }

    @PostMapping("/login")
    public Map<String, Object> login(@Valid @RequestBody LoginRequest request, HttpSession session) {
        UserEntity user = userRepository.findByUsernameAndEnabledTrue(request.getUsername())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED.value(), "用户名或密码错误"));
        if (!user.getPassword().equals(request.getPassword())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED.value(), "用户名或密码错误");
        }
        sessionUserService.saveSessionUser(session, user);
        return buildUser(user);
    }

    @PostMapping("/logout")
    public Map<String, Object> logout(HttpSession session) {
        session.invalidate();
        return Map.of("success", true);
    }

    @GetMapping("/me")
    public Map<String, Object> me(HttpSession session) {
        SessionUser currentUser = sessionUserService.requireLogin(session);
        UserEntity user = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED.value(), "登录状态已失效"));
        return buildUser(user);
    }

    private Map<String, Object> buildUser(UserEntity user) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("id", user.getId());
        body.put("username", user.getUsername());
        body.put("fullName", user.getFullName());
        body.put("role", user.getRole());
        body.put("success", true);
        return body;
    }

    public static class LoginRequest {
        @NotBlank(message = "请输入用户名")
        private String username;
        @NotBlank(message = "请输入密码")
        private String password;

        public String getUsername() {
            return username;
        }

        public void setUsername(String username) {
            this.username = username;
        }

        public String getPassword() {
            return password;
        }

        public void setPassword(String password) {
            this.password = password;
        }
    }
}

