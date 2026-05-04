package com.notify.app.repo;

import com.notify.app.domain.FriendRequest;
import com.notify.app.domain.FriendRequestStatus;
import com.notify.app.domain.User;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FriendRequestRepository extends JpaRepository<FriendRequest, Long> {

    List<FriendRequest> findByToUserAndStatusOrderByCreatedAtDesc(User toUser, FriendRequestStatus status);

    List<FriendRequest> findByFromUserAndStatusOrderByCreatedAtDesc(User fromUser, FriendRequestStatus status);

    Optional<FriendRequest> findByFromUserAndToUser(User fromUser, User toUser);

    boolean existsByFromUserAndToUserAndStatus(User fromUser, User toUser, FriendRequestStatus status);

    @Query(
            "SELECT fr FROM FriendRequest fr WHERE fr.status = :accepted AND ((fr.fromUser = :a AND fr.toUser = :b) OR (fr.fromUser = :b AND fr.toUser = :a))")
    Optional<FriendRequest> findAcceptedBetween(
            @Param("a") User a, @Param("b") User b, @Param("accepted") FriendRequestStatus accepted);

    @Query(
            "SELECT fr FROM FriendRequest fr JOIN FETCH fr.fromUser JOIN FETCH fr.toUser WHERE fr.status = :st AND (fr.fromUser = :u OR fr.toUser = :u)")
    List<FriendRequest> findAllByUserAndStatus(@Param("u") User u, @Param("st") FriendRequestStatus st);
}
