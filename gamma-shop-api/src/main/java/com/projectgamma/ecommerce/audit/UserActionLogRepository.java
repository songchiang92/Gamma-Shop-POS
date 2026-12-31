package com.projectgamma.ecommerce.audit;

import com.projectgamma.ecommerce.user.Role;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserActionLogRepository extends JpaRepository<UserActionLog, Long> {

    /** Newest first. Both filters are optional. */
    @Query(value = "select l from UserActionLog l left join fetch l.user u "
            + "where (:userId is null or u.id = :userId) and (:role is null or u.role = :role) order by l.id desc",
            countQuery = "select count(l) from UserActionLog l left join l.user u "
                    + "where (:userId is null or u.id = :userId) and (:role is null or u.role = :role)")
    Page<UserActionLog> search(@Param("userId") Long userId, @Param("role") Role role, Pageable pageable);
}
