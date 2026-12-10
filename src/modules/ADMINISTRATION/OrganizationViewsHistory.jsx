import { useState } from 'react';
import { Alert, Button, Modal, Segmented, Table } from 'antd';
import { useQuery } from '@tanstack/react-query';
import { PROD_AXIOS_INSTANCE } from '../../config/Api';
import AdministrationDatePicker from './AdministrationDatePicker';

const pageSize = 20;
const timeColumn = { title: 'Время (МСК)', dataIndex: 'time', width: 110, render: (time) => time ?? '—' };
const viewColumns = [
    { title: 'ID', dataIndex: 'org_id', width: 100 },
    { title: 'Организация', dataIndex: 'org_name', render: (name) => name || '—' },
    timeColumn,
];
const filterLabels = {
    id: 'ID', name: 'Наименование', inn: 'ИНН', towns: 'Город', comment: 'Заметка',
    companies: 'Компания', curators: 'Куратор', profiles: 'Профиль', regions: 'Регион',
    price_statuses: 'Статус цен', price_status: 'Статус цен', rate_lists: 'Списки',
    client_statuses: 'Статус', dealer_status: 'Статус дилера', profsound: 'Профзвук',
    contact_user: 'Контактное лицо', address: 'Адрес', phone: 'Телефон', email: 'Электронная почта',
    site: 'Вебсайт', creator: 'Создатель', created_date: 'Дата создания',
    create_date: 'Дата создания', active_date: 'Дата последнего обновления',
};
const dateFilters = new Set(['created_date', 'create_date', 'active_date']);
const filterDate = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow' });
const displayDate = (value) => {
    const date = new Date(Number(value));
    return Number.isNaN(date.getTime()) ? String(value) : filterDate.format(date);
};
const displayFilter = (key, value) => {
    if (dateFilters.has(key) && Array.isArray(value)) {
        const [from, to] = value;
        return [from == null ? null : `с ${displayDate(from)}`,
            to == null ? null : `по ${displayDate(to)}`].filter(Boolean).join(' ');
    }

    return Array.isArray(value) ? value.join(', ') : String(value);
};
const searchColumns = [
    { title: 'Поиск по всем параметрам', dataIndex: ['criteria', 'search_all'], width: '33%',
        render: (value) => value ?? '—' },
    { title: 'Фильтры', dataIndex: 'criteria',
        render: (criteria) => {
            const filters = Object.entries(criteria).filter(([key]) => key !== 'search_all');
            return filters.length ? (
                <ul className="sa-administration-search-filters">
                    {filters.map(([key, value]) => (
                        <li key={key}><strong>{filterLabels[key] ?? key}</strong> {displayFilter(key, value)}</li>
                    ))}
                </ul>
            ) : '—';
        } },
    timeColumn,
];
const activityTypes = [
    { label: 'Просмотры', value: 'views' },
    { label: 'Поисковые запросы', value: 'searches' },
];

export default function OrganizationViewsHistory({ user, companyId, viewerId, endpoint, initialDate, onClose }) {
    const [{ date, page, type }, setSelection] = useState(() => ({ date: initialDate, page: 1, type: 'views' }));
    const day = date.format('YYYY-MM-DD');
    const showSearches = type === 'searches';
    const history = useQuery({
        queryKey: ['sales-administration-org-activity', viewerId, companyId, user.id, type, day, page],
        retry: false,
        queryFn: async ({ signal }) => {
            const response = await PROD_AXIOS_INSTANCE.get(`${endpoint}/organization-${type}`, {
                signal,
                params: { company_id: companyId, date: day, page },
            });
            return response.data;
        },
    });

    return (
        <Modal open onCancel={onClose} footer={null} width={760}
            title={`История действий — ${user.full_name}`}>
            <div className="sa-administration-history-date">
                <AdministrationDatePicker id="sales-org-views-date" value={date}
                    onChange={(value) => setSelection({ date: value, page: 1, type })} />
                <Segmented aria-label="Действия пользователя" value={type} options={activityTypes}
                    onChange={(value) => setSelection({ date, page: 1, type: value })} />
            </div>
            {history.isError ? (
                <Alert type="error" showIcon message="Не удалось загрузить историю"
                    action={<Button onClick={() => history.refetch()}>Повторить</Button>} />
            ) : (
                <Table className="sa-administration-history-table" rowKey={showSearches ? 'id' : 'org_id'} size="small"
                    columns={showSearches ? searchColumns : viewColumns} dataSource={history.data?.data ?? []}
                    loading={history.isPending} scroll={{ y: '50vh' }}
                    pagination={{ current: page, pageSize, total: history.data?.total, showSizeChanger: false,
                        showTotal: (total) => showSearches ? `Поисковых запросов: ${total}` : `Просмотрено организаций: ${total}`,
                        onChange: (nextPage) => setSelection({ date, page: nextPage, type }),
                    }}
                    locale={{ emptyText: history.isPending ? ' ' : (
                        showSearches ? 'За этот день поисковых запросов нет' : 'За этот день просмотров нет'
                    ) }} />
            )}
        </Modal>
    );
}
