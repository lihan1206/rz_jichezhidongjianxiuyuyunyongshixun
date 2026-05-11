package com.rztrain.training;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TrainingRepository extends JpaRepository<TrainingEntity, Long> {
    List<TrainingEntity> findAllByOrderByIdAsc();
    List<TrainingEntity> findAllByUserIdOrderByIdAsc(Long userId);
}

