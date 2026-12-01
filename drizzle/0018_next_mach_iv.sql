CREATE TABLE `fx_rate_audit` (
	`id` int AUTO_INCREMENT NOT NULL,
	`zmwPerUsd` int NOT NULL,
	`changedBy` int,
	`changedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `fx_rate_audit_id` PRIMARY KEY(`id`)
);
