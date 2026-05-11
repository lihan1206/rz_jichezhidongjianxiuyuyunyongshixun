package com.rztrain.maintenance;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MaintenanceStepRepository extends JpaRepository<MaintenanceStepEntity, Long> {
    List<MaintenanceStepEntity> findAllByOrderByStepNoAsc();
}

