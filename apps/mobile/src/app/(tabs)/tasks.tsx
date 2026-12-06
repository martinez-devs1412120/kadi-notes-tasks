import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { TaskRow } from '@/components/TaskRow';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Fab } from '@/components/ui/Fab';
import { BrandHeader, Screen } from '@/components/ui/Screen';
import { SearchBar } from '@/components/ui/SearchBar';
import { AppText } from '@/components/ui/Text';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { filterTasks } from '@/lib/tasks';
import { FONTS } from '@/lib/theme';
import type { Task, TaskFilter } from '@/lib/types';
import { useStore } from '@/store/useStore';

const FILTERS: { id: TaskFilter; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'done', label: 'Done' },
  { id: 'all', label: 'All' },
];

const EMPTY: Record<TaskFilter, string> = {
  today: 'No tasks scheduled today.',
  upcoming: 'No upcoming tasks.',
  overdue: 'Nothing overdue. Nice.',
  done: 'Nothing completed yet.',
  all: 'No tasks yet.',
};

export default function TasksScreen() {
  const t = useTheme();
  const tasks = useStore((s) => s.tasks);
  const toggleTask = useStore((s) => s.toggleTask);
  const [filter, setFilter] = useState<TaskFilter>('today');
  const [query, setQuery] = useState('');
  const now = useNow();

  const list = useMemo(
    () => filterTasks(tasks, filter, query, now),
    [tasks, filter, query, now],
  );
  const openTask = (task: Task) => router.push(`/task/${task.id}`);

  return (
    <View style={styles.root}>
      <Screen>
        <BrandHeader />

        <View style={styles.head}>
          <AppText variant="title" style={{ fontFamily: FONTS.extra }}>
            Tasks
          </AppText>
          <View style={[styles.countTag, { borderColor: t.line }]}>
            <AppText variant="micro" color={t.ink2} uppercase>
              {list.length} shown
            </AppText>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}>
          {FILTERS.map((item) => (
            <Chip
              key={item.id}
              label={item.label}
              active={filter === item.id}
              onPress={() => setFilter(item.id)}
            />
          ))}
        </ScrollView>

        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Search tasks"
        />

        <View style={{ height: 16 }} />

        {list.length === 0 ? (
          <EmptyState
            icon="check-square"
            message={query.trim() ? `No tasks matching “${query.trim()}”.` : EMPTY[filter]}
          />
        ) : (
          list.map(({ task, date }) => (
            <TaskRow
              key={`${task.id}|${date}`}
              task={task}
              date={date}
              showDate={filter !== 'today'}
              onToggle={(item, day) => toggleTask(item.id, day)}
              onPress={openTask}
            />
          ))
        )}
      </Screen>

      <Fab onPress={() => router.push('/task/new')} label="New task" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  countTag: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  filters: { gap: 6, paddingVertical: 13, paddingRight: 6 },
});
