package com.ece.ece_website;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class EceWebsiteApplication {

	public static void main(String[] args) throws java.io.IOException {
        if (args.length > 0 && args[0].equals("bootstrap-admin")) {
            if (args.length != 2) throw new IllegalArgumentException("Usage: bootstrap-admin <username>");
            var app = new SpringApplication(EceWebsiteApplication.class);
            app.setWebApplicationType(org.springframework.boot.WebApplicationType.NONE);
            try (var context = app.run()) {
                var console = System.console();
                String password = console == null
                    ? new java.io.BufferedReader(new java.io.InputStreamReader(System.in)).readLine()
                    : new String(console.readPassword("Current password or new temporary password: "));
                context.getBean(com.ece.ece_website.service.AdminService.class).bootstrap(args[1], password);
            }
            return;
        }
		SpringApplication.run(EceWebsiteApplication.class, args);
	}

}
