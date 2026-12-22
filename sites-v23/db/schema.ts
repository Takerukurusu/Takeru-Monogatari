import {sqliteTable,integer,text,primaryKey} from "drizzle-orm/sqlite-core";
export const events=sqliteTable("events",{owner:text().notNull(),rev:integer().notNull(),stamp:text().notNull(),body:text().notNull()},t=>[primaryKey({columns:[t.owner,t.rev]})])
export const backups=sqliteTable("backups",{owner:text().notNull(),day:text().notNull(),rev:integer().notNull(),body:text().notNull()},t=>[primaryKey({columns:[t.owner,t.day]})])
