'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Toaster, toast } from 'sonner';
import { Check, ChevronsUpDown } from 'lucide-react';
import { FieldLabel } from '@/components/common/field-label';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { routeUsers } from '@/domain/constants/routes';
import { User } from '@/domain/types/user';
import { addTrickpediaMaintainer, removeTrickpediaMaintainer } from '@/infrastructure/clients/trickpedia.client';
import { getUsers } from '@/infrastructure/clients/user.client';
import { cn } from '@/lib/utils';

function getDisplayName(user: User): string {
  return [user.firstName, user.lastName].filter(Boolean).join(' ');
}

/** Searchable picker over all users; the search matches the username (case-insensitive substring). */
function UserPicker({ users, value, disabled, onChange }: { users: User[]; value: string; disabled: boolean; onChange: (username: string) => void }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const query = search.trim().toLowerCase();
  const visibleUsers = query ? users.filter(user => user.username.toLowerCase().includes(query)) : users;
  const selectedUser = users.find(user => user.username === value);

  return (
    <Popover
      open={open}
      onOpenChange={nextOpen => {
        setOpen(nextOpen);
        if (!nextOpen) setSearch('');
      }}
    >
      <PopoverTrigger asChild>
        <Button id="maintainer-username" type="button" variant="outline" role="combobox" aria-expanded={open} disabled={disabled} className="w-full justify-between bg-transparent font-normal hover:border-primary">
          <span className={cn('truncate', !selectedUser && 'text-muted-foreground')}>{selectedUser ? selectedUser.username : 'Select a user'}</span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] p-0">
        <Command shouldFilter={false}>
          <CommandInput placeholder="Search username ..." value={search} onValueChange={setSearch} />
          <CommandList>
            <CommandEmpty>No users found.</CommandEmpty>
            <CommandGroup>
              {visibleUsers.map(user => {
                const displayName = getDisplayName(user);
                return (
                  <CommandItem
                    key={user.username}
                    value={user.username}
                    onSelect={() => {
                      onChange(user.username);
                      setOpen(false);
                      setSearch('');
                    }}
                  >
                    <Check className={cn('mr-2 h-4 w-4 shrink-0', value === user.username ? 'opacity-100' : 'opacity-0')} />
                    <span className="truncate">{user.username}</span>
                    {displayName && <span className="ml-2 truncate text-muted-foreground">{displayName}</span>}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export function MaintainersEditor({ maintainers }: { maintainers: string[] }) {
  const { data: session } = useSession();
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);
  const [users, setUsers] = useState<User[] | null>(null);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let cancelled = false;
    getUsers()
      .then(data => {
        if (cancelled) return;
        setUsers([...data].sort((a, b) => a.username.localeCompare(b.username, undefined, { sensitivity: 'base' })));
      })
      .catch((error: Error) => {
        if (cancelled) return;
        setLoadError(error.message || 'Could not load users.');
        console.error(error.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const maintainerSet = new Set(maintainers.map(maintainer => maintainer.toLowerCase()));
  const selectableUsers = (users ?? []).filter(user => !maintainerSet.has(user.username.toLowerCase()));
  const selectedUsername = selectableUsers.some(user => user.username === username) ? username : '';

  const run = async (action: () => Promise<void>, successMessage: string) => {
    setBusy(true);
    try {
      await action();
      toast.success(successMessage);
      router.refresh();
    } catch (error: any) {
      toast.error(error.message);
      console.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAdd = (event: FormEvent) => {
    event.preventDefault();
    if (!selectedUsername) return;

    run(async () => {
      await addTrickpediaMaintainer(selectedUsername, session);
      setUsername('');
    }, `${selectedUsername} is now a maintainer.`);
  };

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-border bg-background p-4 shadow-xs sm:p-5">
      <Toaster richColors />
      <h2 className="text-lg font-semibold">Maintainers</h2>

      {maintainers.length === 0 ? (
        <p className="text-sm text-muted-foreground">No maintainers yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {maintainers.map(maintainer => (
            <li key={maintainer} className="flex items-center justify-between gap-3 py-2">
              <Link href={`${routeUsers}/${encodeURIComponent(maintainer)}`} className="min-w-0 truncate font-medium hover:underline">
                {maintainer}
              </Link>
              <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => run(() => removeTrickpediaMaintainer(maintainer, session), `${maintainer} is no longer a maintainer.`)}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleAdd} className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <FieldLabel id="maintainer-username" label="Username" className="text-sm font-medium leading-none" />
          <UserPicker users={selectableUsers} value={selectedUsername} disabled={busy || users === null} onChange={setUsername} />
          {loadError && (
            <p className="text-xs font-medium text-critical" role="alert">
              {loadError}
            </p>
          )}
        </div>
        <Button type="submit" variant="action" className="self-end" disabled={busy || !selectedUsername}>
          Add maintainer
        </Button>
      </form>
    </section>
  );
}
