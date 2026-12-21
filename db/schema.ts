import {integer, sqliteTable, text} from 'drizzle-orm/sqlite-core'

export const workspaces = sqliteTable('workspaces',{
  owner: text('owner').primaryKey(),
  revision: integer('revision').notNull(),
  snapshot: text('snapshot').notNull(),
  changed: integer('changed').notNull()
})
