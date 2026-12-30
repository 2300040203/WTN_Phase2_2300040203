package com.collegelms.student.kafka;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

@Configuration
public class StudentEventKafkaConfiguration {
    @Bean
    NewTopic studentEventsTopic() {
        return TopicBuilder.name("student-events").partitions(1).replicas(1).build();
    }
}
