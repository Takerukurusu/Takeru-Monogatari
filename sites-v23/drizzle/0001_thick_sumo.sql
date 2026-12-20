CREATE TABLE `backups` (
	`owner` text NOT NULL,
	`day` text NOT NULL,
	`rev` integer NOT NULL,
	`body` text NOT NULL,
	PRIMARY KEY(`owner`, `day`)
);
