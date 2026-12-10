import { useRef, useState } from 'react';
import { Alert, Button, Checkbox, Input, Result, Select, Skeleton, Table, Tooltip, Typography } from 'antd';
import { SettingOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import TableHeaderFilter from '../../components/template/TABLE/TableHeaderFilter';
import { PROD_AXIOS_INSTANCE } from '../../config/Api';
import { ROUTE_PREFIX } from '../../config/config';
import { canAccessSalesAdministration } from '../../config/salesAccess';
import { usePageTheme } from '../../context/PageThemeContext';
import AdministrationDatePicker, { getMoscowToday } from './AdministrationDatePicker';
import AdministrationLevels from './AdministrationLevels';
import OrganizationViewsHistory from './OrganizationViewsHistory';
import './administration.css';
import '../../assets/organization-view-progress.css';

const endpoint = `${ROUTE_PREFIX}/sales-administration/users`;
const levels = [
    { value: 1, label: 'Начальный' },
    { value: 2, label: 'Средний' },
    { value: 3, label: 'Продвинутый' },
];
const nameOrder = new Intl.Collator('ru', { sensitivity: 'base' });
const viewsPercent = new Intl.NumberFormat('ru-RU', { style: 'percent', maximumFractionDigits: 2 });
const placeholderRows = Array.from({ length: 10 }, (_, id) => ({ id }));
const normalizeName = (value) => value.normalize('NFC').toLowerCase().replaceAll('ё', 'е');

export default function AdministrationPage({ userdata }) {
    if (!canAccessSalesAdministration(userdata)) {
        return <Result status="403" title="Нет доступа к администрированию" />;
    }

    const { id, active_company: companyId } = userdata.user;
    return <AdministrationUsers key={`${id}:${companyId}`} userId={id} companyId={companyId} />;
}

function AdministrationUsers({ userId, companyId }) {
    const isMainTheme = usePageTheme() === 'main';
    const tableRef = useRef(null);
    const [nameSearch, setNameSearch] = useState('');
    const [levelsOpen, setLevelsOpen] = useState(false);
    const [historyUser, setHistoryUser] = useState(null);
    const [selectedDate, setSelectedDate] = useState(null);
    const today = getMoscowToday();
    const date = selectedDate ?? today;
    const day = date.format('YYYY-MM-DD');
    const usersKey = ['sales-administration', userId, companyId];
    const queryClient = useQueryClient();
    const users = useQuery({
        queryKey: [...usersKey, day],
        retry: false,
        refetchInterval: 30000,
        queryFn: async ({ signal }) => {
            const response = await PROD_AXIOS_INSTANCE.get(endpoint, {
                signal,
                params: { company_id: companyId, date: day },
            });
            return response.data.data;
        },
    });
    const save = useMutation({
        mutationFn: ({ id, changes }) =>
            PROD_AXIOS_INSTANCE.patch(`${endpoint}/${id}`, { company_id: companyId, ...changes }),
        onMutate: () => queryClient.cancelQueries({ queryKey: usersKey }),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: usersKey }),
    });

    if (users.error?.response?.status === 403 || save.error?.response?.status === 403) {
        return <Result status="403" title="Нет доступа к администрированию" />;
    }

    const showSkeleton = isMainTheme && users.isPending;
    const searchTerms = normalizeName(nameSearch).trim().split(/\s+/).filter(Boolean);
    const rows = showSkeleton
        ? placeholderRows
        : (users.data ?? []).filter(({ full_name }) => {
            const name = normalizeName(full_name);
            return searchTerms.every((term) => name.includes(term));
        }).sort((a, b) => nameOrder.compare(a.full_name, b.full_name));
    const columns = [
        {
            title: (
                <TableHeaderFilter label="ФИО">
                    <Input
                        aria-label="Поиск по ФИО"
                        allowClear
                        value={nameSearch}
                        onChange={(event) => {
                            setNameSearch(event.target.value);
                            if (isMainTheme) tableRef.current?.scrollTo({ top: 0 });
                        }}
                    />
                </TableHeaderFilter>
            ),
            dataIndex: 'full_name',
            rowScope: 'row',
            onHeaderCell: () => ({ className: 'sa-table-filter-cell' }),
        },
        {
            title: 'Уровень', dataIndex: 'level', width: 200,
            render: (level, user) => (
                <Select
                    aria-label={`Уровень — ${user.full_name}`}
                    options={levels}
                    value={level}
                    size={isMainTheme ? 'small' : 'middle'}
                    disabled={save.isPending}
                    style={{ width: '100%' }}
                    onChange={(value) => save.mutate({ id: user.id, changes: { level: value } })}
                />
            ),
        },
        {
            title: 'Отслеживать действия', dataIndex: 'track_actions', width: 210, align: 'center',
            render: (checked, user) => (
                <Checkbox
                    aria-label={`Отслеживать действия — ${user.full_name}`}
                    checked={checked}
                    disabled={save.isPending}
                    onChange={(event) => save.mutate({
                        id: user.id, changes: { track_actions: event.target.checked },
                    })}
                />
            ),
        },
        {
            title: 'Просмотры за день', dataIndex: 'org_views', width: 170, align: 'center',
            render: (views, user) => {
                if (views == null) return '—';
                const target = user.daily_org_views;
                const ratio = target > 0 ? views / target : null;
                const details = target == null ? `Просмотрено ${views}. Лимит не задан.` : `Просмотрено ${views} из ${target}`;
                return (
                    <Tooltip title={details} trigger={['hover', 'focus']}>
                        {ratio === null ? (
                            <span tabIndex={0}>{views} · {target == null ? 'норма не задана' : 'норма 0'}</span>
                        ) : (
                            <span tabIndex={0} className="sa-administration-progress sa-org-view-percent"
                                style={{ '--views-fill': `${Math.min(ratio, 1) * 100}%` }}>
                                <span>{viewsPercent.format(ratio)}</span>
                                <span className="sa-administration-progress-track" aria-hidden="true" />
                            </span>
                        )}
                    </Tooltip>
                );
            },
        },
    ];
    const tableColumns = showSkeleton ? columns.map((column) => ({
        ...column,
        render: () => <Skeleton.Input active block size="small" />,
    })) : columns;

    return (
        <main className="sa-administration">
            <header className="ui-pagebar ui-pagebar--date sa-administration-pagebar">
                <Button type={isMainTheme || levelsOpen ? 'primary' : 'default'} icon={<SettingOutlined />}
                    aria-expanded={levelsOpen} aria-controls="sales-administration-levels"
                    onClick={() => setLevelsOpen((open) => !open)}>
                    Уровни
                </Button>
                <Typography.Title level={isMainTheme ? 1 : 3}>Администрирование</Typography.Title>
                <AdministrationDatePicker id="sales-administration-date" value={date}
                    onChange={(value) => setSelectedDate(value.isSame(today, 'day') ? null : value)} />
            </header>
            {users.isError && <Alert type="error" showIcon message="Не удалось загрузить пользователей"
                action={<Button onClick={() => users.refetch()}>Повторить</Button>} />}
            {save.isError && <Alert type="error" showIcon message="Не удалось сохранить настройку. Попробуйте ещё раз." />}
            <div className="sa-administration-content">
                <AdministrationLevels open={levelsOpen} levels={levels} userId={userId} companyId={companyId}
                    onSaved={() => queryClient.invalidateQueries({ queryKey: usersKey })} />
                {(!users.isError || users.data) && (
                    <Table ref={tableRef} className="sa-administration-table" aria-busy={users.isPending}
                        rowKey="id" columns={tableColumns} dataSource={rows} loading={!isMainTheme && users.isPending}
                        onRow={showSkeleton ? undefined : (user) => ({
                            className: 'sa-administration-user-row',
                            tabIndex: 0,
                            onDoubleClick: (event) => {
                                if (!event.target.closest('button, input, label, .ant-select')) setHistoryUser(user);
                            },
                            onKeyDown: (event) => {
                                if (event.key === 'Enter' && event.target === event.currentTarget) setHistoryUser(user);
                            },
                        })}
                        pagination={false} scroll={isMainTheme ? { x: 750, y: '100%' } : { x: 750 }}
                        locale={{ emptyText: searchTerms.length ? 'По этому ФИО никого не найдено' : 'Пользователи с ACL 51 не найдены' }} />
                )}
            </div>
            {historyUser && (
                <OrganizationViewsHistory user={historyUser} companyId={companyId} viewerId={userId} initialDate={date}
                    endpoint={`${endpoint}/${historyUser.id}`} onClose={() => setHistoryUser(null)} />
            )}
        </main>
    );
}
