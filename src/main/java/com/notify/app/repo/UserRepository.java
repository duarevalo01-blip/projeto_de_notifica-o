package com.notify.app.repo;

import com.notify.app.domain.User;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByUsername(String username);

    Optional<User> findByEmail(String email);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    @Query(
            "SELECT u FROM User u WHERE u.id <> :myId AND LOWER(u.username) LIKE LOWER(CONCAT('%', :q, '%')) ORDER BY u.username ASC")
    List<User> searchOthers(@Param("myId") Long myId, @Param("q") String q, Pageable pageable);
}
