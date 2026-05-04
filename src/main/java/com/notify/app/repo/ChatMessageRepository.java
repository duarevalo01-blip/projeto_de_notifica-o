package com.notify.app.repo;

import com.notify.app.domain.ChatMessage;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

    @Query(
            "SELECT m FROM ChatMessage m JOIN FETCH m.fromUser JOIN FETCH m.toUser WHERE "
                    + "(m.fromUser.id = :a AND m.toUser.id = :b) OR (m.fromUser.id = :b AND m.toUser.id = :a) "
                    + "ORDER BY m.createdAt ASC")
    List<ChatMessage> findConversation(@Param("a") Long userIdA, @Param("b") Long userIdB);
}
