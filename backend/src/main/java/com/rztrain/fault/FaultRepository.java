package com.rztrain.fault;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FaultRepository extends JpaRepository<FaultEntity, Long> {
    List<FaultEntity> findAllByOrderByIdAsc();
}

