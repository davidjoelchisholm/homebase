-- ============================================================
-- HomeBase — Initial Schema
-- Run this in your Supabase SQL editor or via `supabase db push`
-- ============================================================

-- Households
create table households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  admin_user_id uuid references auth.users(id),
  end_of_day_alert_time time default '21:00:00',
  created_at timestamptz default now()
);

-- Household members
create table household_members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references households(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  display_name text,
  role text default 'member', -- 'admin' | 'member'
  joined_at timestamptz default now(),
  unique(household_id, user_id)
);

-- Invite tokens
create table invite_tokens (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references households(id) on delete cascade,
  token text unique not null,
  created_by uuid references auth.users(id),
  used_by uuid references auth.users(id),
  used_at timestamptz,
  expires_at timestamptz default (now() + interval '7 days'),
  created_at timestamptz default now()
);

-- Task definitions
create table tasks (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references households(id) on delete cascade,
  title text not null,
  type text not null, -- 'recurring' | 'conditional' | 'one_time' | 'checklist'
  assigned_to uuid references auth.users(id),
  -- Recurring
  frequency_value integer,
  frequency_unit text, -- 'day' | 'week' | 'month'
  anchor_date date,
  -- Conditional
  condition_type text, -- 'user_working'
  condition_user_id uuid references auth.users(id),
  -- One-time / checklist
  due_date date,
  is_active boolean default true,
  created_by uuid references auth.users(id),
  created_at timestamptz default now()
);

-- Checklist sub-items
create table checklist_items (
  id uuid primary key default gen_random_uuid(),
  task_id uuid references tasks(id) on delete cascade,
  title text not null,
  sort_order integer default 0
);

-- Task instances (generated per day)
create table task_instances (
  id uuid primary key default gen_random_uuid(),
  task_id uuid references tasks(id) on delete cascade,
  household_id uuid references households(id) on delete cascade,
  assigned_to uuid references auth.users(id),
  due_date date not null,
  is_complete boolean default false,
  completed_by uuid references auth.users(id),
  completed_at timestamptz,
  created_at timestamptz default now(),
  unique(task_id, due_date)
);

-- Checklist item completions
create table checklist_item_completions (
  id uuid primary key default gen_random_uuid(),
  task_instance_id uuid references task_instances(id) on delete cascade,
  checklist_item_id uuid references checklist_items(id) on delete cascade,
  is_complete boolean default false,
  completed_by uuid references auth.users(id),
  completed_at timestamptz
);

-- Daily working status
create table daily_status (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  household_id uuid references households(id) on delete cascade,
  date date not null,
  is_working boolean default false,
  updated_at timestamptz default now(),
  unique(user_id, date)
);

-- In-app notifications
create table notifications (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references households(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  message text not null,
  is_read boolean default false,
  created_at timestamptz default now()
);

-- ============================================================
-- Row Level Security
-- ============================================================

alter table households enable row level security;
alter table household_members enable row level security;
alter table invite_tokens enable row level security;
alter table tasks enable row level security;
alter table checklist_items enable row level security;
alter table task_instances enable row level security;
alter table checklist_item_completions enable row level security;
alter table daily_status enable row level security;
alter table notifications enable row level security;

-- Helper: is the current user a member of a given household?
create or replace function is_household_member(hid uuid)
returns boolean
language sql
security definer
as $$
  select exists (
    select 1 from household_members
    where household_id = hid and user_id = auth.uid()
  );
$$;

-- Helper: get the current user's household id
create or replace function my_household_id()
returns uuid
language sql
security definer
as $$
  select household_id from household_members
  where user_id = auth.uid()
  limit 1;
$$;

-- Helper: is the current user admin of their household?
create or replace function is_my_household_admin()
returns boolean
language sql
security definer
as $$
  select exists (
    select 1 from household_members
    where user_id = auth.uid() and role = 'admin'
  );
$$;

-- households
create policy "Members can view their household"
  on households for select
  using (is_household_member(id));

create policy "Admin can update their household"
  on households for update
  using (admin_user_id = auth.uid());

create policy "Authenticated users can create households"
  on households for insert
  with check (auth.uid() is not null);

-- household_members
create policy "Members can view household members"
  on household_members for select
  using (is_household_member(household_id));

create policy "Users can insert themselves via invite"
  on household_members for insert
  with check (user_id = auth.uid());

create policy "Admin can manage members"
  on household_members for delete
  using (is_my_household_admin());

-- invite_tokens
create policy "Admin can create invite tokens"
  on invite_tokens for insert
  with check (is_my_household_admin() and created_by = auth.uid());

create policy "Anyone can read invite tokens (for validation)"
  on invite_tokens for select
  using (true);

create policy "Users can mark token as used"
  on invite_tokens for update
  using (true);

-- tasks
create policy "Members can view tasks"
  on tasks for select
  using (is_household_member(household_id));

create policy "Admin can insert tasks"
  on tasks for insert
  with check (is_my_household_admin() and household_id = my_household_id());

create policy "Admin can update tasks"
  on tasks for update
  using (is_my_household_admin());

create policy "Admin can delete tasks"
  on tasks for delete
  using (is_my_household_admin());

-- checklist_items
create policy "Members can view checklist items"
  on checklist_items for select
  using (
    exists (
      select 1 from tasks t
      where t.id = checklist_items.task_id
      and is_household_member(t.household_id)
    )
  );

create policy "Admin can manage checklist items"
  on checklist_items for all
  using (is_my_household_admin());

-- task_instances
create policy "Members can view task instances"
  on task_instances for select
  using (is_household_member(household_id));

create policy "Members can insert task instances (engine)"
  on task_instances for insert
  with check (is_household_member(household_id));

create policy "Members can complete tasks"
  on task_instances for update
  using (is_household_member(household_id));

-- checklist_item_completions
create policy "Members can manage checklist completions"
  on checklist_item_completions for all
  using (
    exists (
      select 1 from task_instances ti
      where ti.id = checklist_item_completions.task_instance_id
      and is_household_member(ti.household_id)
    )
  );

-- daily_status
create policy "Members can view household daily status"
  on daily_status for select
  using (is_household_member(household_id));

create policy "Users can insert their own status"
  on daily_status for insert
  with check (user_id = auth.uid());

create policy "Users can update their own status"
  on daily_status for update
  using (user_id = auth.uid());

-- notifications
create policy "Users can view their own notifications"
  on notifications for select
  using (user_id = auth.uid());

create policy "Users can update their own notifications"
  on notifications for update
  using (user_id = auth.uid());

-- Service role can insert notifications (edge function)
create policy "Service role can insert notifications"
  on notifications for insert
  with check (true);

-- ============================================================
-- Realtime publications
-- ============================================================

alter publication supabase_realtime add table task_instances;
alter publication supabase_realtime add table notifications;
alter publication supabase_realtime add table daily_status;
alter publication supabase_realtime add table household_members;
