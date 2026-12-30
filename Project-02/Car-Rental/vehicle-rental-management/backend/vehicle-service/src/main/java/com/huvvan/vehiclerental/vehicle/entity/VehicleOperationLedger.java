package com.huvvan.vehiclerental.vehicle.entity;
import jakarta.persistence.*;import java.time.Instant;import java.util.UUID;
@Entity @Table(name="vehicle_operation_ledger",uniqueConstraints=@UniqueConstraint(name="uk_vehicle_operation_id",columnNames="operation_id"))
public class VehicleOperationLedger {
 @Id @GeneratedValue(strategy=GenerationType.UUID) UUID id;
 @Column(name="operation_id",nullable=false,length=64) String operationId;
 @Column(name="payload_hash",nullable=false,length=64) String payloadHash;
 @Column(name="operation_type",nullable=false,length=20) String operationType;
 @Column(name="booking_id",nullable=false) UUID bookingId;
 @Column(name="booking_reference",nullable=false,length=40) String bookingReference;
 @Column(name="vehicle_id",nullable=false) UUID vehicleId;
 @Column(name="changed_by",nullable=false) UUID changedBy;
 @Column(nullable=false,length=500) String reason;
 @Enumerated(EnumType.STRING) @Column(name="result_status",nullable=false,length=30) OperationResultStatus resultStatus;
 @Enumerated(EnumType.STRING) @Column(name="previous_vehicle_status",length=20) VehicleStatus previousVehicleStatus;
 @Enumerated(EnumType.STRING) @Column(name="new_vehicle_status",length=20) VehicleStatus newVehicleStatus;
 @Column(name="result_payload",columnDefinition="TEXT") String resultPayload;
 @Column(name="created_at",nullable=false,updatable=false) Instant createdAt=Instant.now();
 @Column(name="processed_at") Instant processedAt;
 protected VehicleOperationLedger(){}
 public VehicleOperationLedger(String op,String hash,String type,UUID booking,String ref,UUID vehicle,UUID changed,String reason){operationId=op;payloadHash=hash;operationType=type;bookingId=booking;bookingReference=ref;vehicleId=vehicle;changedBy=changed;this.reason=reason;}
 public String getOperationId(){return operationId;}public String getPayloadHash(){return payloadHash;}public OperationResultStatus getResultStatus(){return resultStatus;}public String getResultPayload(){return resultPayload;}public VehicleStatus getPreviousVehicleStatus(){return previousVehicleStatus;}public VehicleStatus getNewVehicleStatus(){return newVehicleStatus;}public Instant getProcessedAt(){return processedAt;}
 public void success(VehicleStatus old,VehicleStatus next,String result){resultStatus=OperationResultStatus.SUCCESS;previousVehicleStatus=old;newVehicleStatus=next;resultPayload=result;processedAt=Instant.now();}
 public void conflict(String result){resultStatus=OperationResultStatus.CONFLICT;resultPayload=result;processedAt=Instant.now();}
}
