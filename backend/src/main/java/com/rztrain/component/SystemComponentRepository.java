package com.rztrain.component;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SystemComponentRepository extends JpaRepository<SystemComponentEntity, Long> {
    List<SystemComponentEntity> findAllByOrderByIdAsc();
}

