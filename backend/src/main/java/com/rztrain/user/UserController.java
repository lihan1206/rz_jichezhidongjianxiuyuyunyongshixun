package com.rztrain.user;

import com.rztrain.common.ApiException;
import com.rztrain.common.SessionUserService;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/users")
public class UserController {

    private final UserRepository userRepository;
    private final SessionUserService sessionUserService;

    public UserController(UserRepository userRepository, SessionUserService sessionUserService) {
        this.userRepository = userRepository;
        this.sessionUserService = sessionUserService;
    }

    @GetMapping
    public List<Map<String, Object>> list(HttpSession session) {
        sessionUserService.requireAdmin(session);
        return userRepository.findAllByOrderByIdAsc().stream().map(this::toDto).toList();
    }

    @PostMapping
    public Map<String, Object> create(@Valid @RequestBody UserForm form, HttpSession session) {
        sessionUserService.requireAdmin(session);
        if (userRepository.findByUsername(form.getUsername()).isPresent()) {
            throw new ApiException(HttpStatus.BAD_REQUEST.value(), "用户名已存在");
        }
        if (form.getPassword() == null || form.getPassword().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST.value(), "请输入密码");
        }
        UserEntity user = new UserEntity();
        user.setUsername(form.getUsername());
        user.setPassword(form.getPassword());
        user.setFullName(form.getFullName());
        user.setRole(form.getRole());
        user.setEnabled(form.getEnabled());
        return toDto(userRepository.save(user));
    }

    @PutMapping("/{id}")
    public Map<String, Object> update(@PathVariable Long id, @Valid @RequestBody UserForm form, HttpSession session) {
        sessionUserService.requireAdmin(session);
        UserEntity user = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND.value(), "用户不存在"));
        user.setFullName(form.getFullName());
        user.setRole(form.getRole());
        user.setEnabled(form.getEnabled());
        if (form.getPassword() != null && !form.getPassword().isBlank()) {
            user.setPassword(form.getPassword());
        }
        return toDto(userRepository.save(user));
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> delete(@PathVariable Long id, HttpSession session) {
        sessionUserService.requireAdmin(session);
        UserEntity user = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND.value(), "用户不存在"));
        if ("admin".equals(user.getUsername())) {
            throw new ApiException(HttpStatus.BAD_REQUEST.value(), "不能删除系统管理员");
        }
        userRepository.delete(user);
        return Map.of("success", true);
    }

    private Map<String, Object> toDto(UserEntity user) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("id", user.getId());
        body.put("username", user.getUsername());
        body.put("fullName", user.getFullName());
        body.put("role", user.getRole());
        body.put("enabled", user.getEnabled());
        body.put("createdAt", user.getCreatedAt());
        return body;
    }

    public static class UserForm {
        @NotBlank(message = "请输入用户名")
        private String username;
        private String password;
        @NotBlank(message = "请输入姓名")
        private String fullName;
        @NotBlank(message = "请选择角色")
        private String role;
        @NotNull(message = "请设置启用状态")
        private Boolean enabled;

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

        public String getFullName() {
            return fullName;
        }

        public void setFullName(String fullName) {
            this.fullName = fullName;
        }

        public String getRole() {
            return role;
        }

        public void setRole(String role) {
            this.role = role;
        }

        public Boolean getEnabled() {
            return enabled;
        }

        public void setEnabled(Boolean enabled) {
            this.enabled = enabled;
        }
    }
}
