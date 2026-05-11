package com.rztrain.common;

import com.rztrain.user.UserEntity;
import com.rztrain.user.UserRepository;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class SessionUserService {

    public static final String SESSION_KEY = "SESSION_USER";
    private final UserRepository userRepository;

    public SessionUserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public SessionUser requireLogin(HttpSession session) {
        SessionUser sessionUser = getSessionUser(session).orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED.value(), "请先登录"));
        Optional<UserEntity> user = userRepository.findById(sessionUser.getId());
        if (user.isEmpty() || !user.get().getEnabled()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED.value(), "登录状态已失效");
        }
        return sessionUser;
    }

    public SessionUser requireAdmin(HttpSession session) {
        SessionUser sessionUser = requireLogin(session);
        if (!"ADMIN".equals(sessionUser.getRole())) {
            throw new ApiException(HttpStatus.FORBIDDEN.value(), "无权访问该功能");
        }
        return sessionUser;
    }

    public Optional<SessionUser> getSessionUser(HttpSession session) {
        Object value = session.getAttribute(SESSION_KEY);
        if (value instanceof SessionUser sessionUser) {
            return Optional.of(sessionUser);
        }
        return Optional.empty();
    }

    public void saveSessionUser(HttpSession session, UserEntity user) {
        session.setAttribute(SESSION_KEY, new SessionUser(user.getId(), user.getUsername(), user.getFullName(), user.getRole()));
    }
}

