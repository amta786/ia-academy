package com.edusphere.erp.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.transaction.annotation.EnableTransactionManagement;

@Configuration
@EnableJpaRepositories(basePackages = "com.edusphere.erp.repository")
@EnableTransactionManagement
public class DatabaseConfig {
    // PostgreSQL DataSource & JPA configuration managed via application.yml
}
