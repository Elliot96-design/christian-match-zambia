CREATE TABLE `user_locale_preferences` (
	`userId` int NOT NULL,
	`countryCode` varchar(2),
	`locale` varchar(16) NOT NULL,
	`source` enum('country','manual') NOT NULL DEFAULT 'country',
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `user_locale_preferences_userId` PRIMARY KEY(`userId`)
);
--> statement-breakpoint
ALTER TABLE `user_locale_preferences` ADD CONSTRAINT `user_locale_preferences_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;