package com.huvvan.vehiclerental.booking.repository;
import com.huvvan.vehiclerental.booking.entity.*;import org.springframework.data.jpa.repository.*;import java.util.*;
import org.springframework.data.domain.*;import java.util.*;
import java.time.Instant;import java.util.*;
import org.springframework.transaction.annotation.Transactional;
public interface BookingOutboxRepository extends JpaRepository<BookingOutbox,UUID>{
 Optional<BookingOutbox> findByOperationId(String operationId);
 Optional<BookingOutbox> findTopByBookingIdOrderBySequenceNumberDesc(UUID bookingId);
 Page<BookingOutbox> findByStatus(OutboxStatus status,Pageable pageable);
 @Query("select max(o.sequenceNumber) from BookingOutbox o where o.bookingId=:booking") Optional<Long> maxSequence(UUID booking);
 @Query("select o from BookingOutbox o where (o.status in ('PENDING','RETRY') and o.nextRetryAt<=:now) or (o.status='PROCESSING' and o.claimedAt<:expired) order by o.bookingId,o.sequenceNumber")
 List<BookingOutbox> findCandidates(Instant now,Instant expired);
 @Query("select count(o)>0 from BookingOutbox o where o.bookingId=:booking and o.sequenceNumber<:sequence and o.status<>com.huvvan.vehiclerental.booking.entity.OutboxStatus.PROCESSED")
 boolean earlierUnresolved(UUID booking,long sequence);
 @Transactional
 @Modifying @Query(value="UPDATE booking_outbox SET status='PROCESSING',claimed_at=:now,claimed_by=:worker WHERE id=:id AND ((status IN ('PENDING','RETRY') AND next_retry_at<=:now) OR (status='PROCESSING' AND claimed_at<=:expired))",nativeQuery=true)
 int claim(UUID id,Instant now,Instant expired,String worker);
}
