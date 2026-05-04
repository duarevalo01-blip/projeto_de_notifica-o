package com.notify.app.repo;

import com.notify.app.domain.AppNotification;
import com.notify.app.domain.User;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AppNotificationRepository extends JpaRepository<AppNotification, Long> {

    @Query("SELECT n FROM AppNotification n JOIN FETCH n.fromUser WHERE n.toUser = :to ORDER BY n.createdAt DESC")
    List<AppNotification> findByToUserOrderByCreatedAtDesc(@Param("to") User toUser);

    void deleteByToUser(User toUser);
}
