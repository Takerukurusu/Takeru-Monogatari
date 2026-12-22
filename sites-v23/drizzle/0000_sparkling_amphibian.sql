CREATE TABLE `events` (
	`owner` text NOT NULL,
	`rev` integer NOT NULL,
	`stamp` text NOT NULL,
	`body` text NOT NULL,
	PRIMARY KEY(`owner`, `rev`)
);
