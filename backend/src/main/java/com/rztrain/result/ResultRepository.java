package com.rztrain.result;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ResultRepository extends JpaRepository<ResultEntity, Long> {
    List<ResultEntity> findAllByOrderByIdDesc();
    List<ResultEntity> findAllByUserIdOrderByIdDesc(Long userId);
}

