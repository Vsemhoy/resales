import {useEffect, useRef, useState} from 'react';
import {Alert, Button, DatePicker, Dropdown, Empty, Input, Layout, Pagination, Select, Skeleton, Space, Tag, Tooltip} from 'antd';
import {CloseOutlined, FilterOutlined, UserOutlined} from '@ant-design/icons';
import {InboxStackIcon} from '@heroicons/react/24/solid';
import {keepPreviousData, useQuery} from '@tanstack/react-query';
import dayjs from 'dayjs';
import {Link, useHref, useSearchParams} from 'react-router-dom';
import {PROD_AXIOS_INSTANCE} from '../../config/Api';
import {ROUTE_PREFIX} from '../../config/config';
import {ANTD_PAGINATION_LOCALE} from '../../config/Localization';
import {FullNameText, ShortName} from '../../components/helpers/TextHelpers';
import TableHeaderFilter from '../../components/template/TABLE/TableHeaderFilter';
import {getBidListFilters} from '../BID_PAGE/api/bids.api';

const DEFAULT_PAGE_SIZE = 30;
const PAGE_SIZES = [10, DEFAULT_PAGE_SIZE, 50, 100];
const displayText = (value) => value || '—';
const projectEditorPath = (project, orgsPath = '/orgs') =>
    `${orgsPath}/${project.organization_id}?tab=p&project=${project.id}`;

function ProjectId({id, company_name, company_color}) {
    return (
        <div className="sa-org-id-content">
            <span>{id}</span>
            {company_color && (
                <span
                    className="sa-org-company-dot"
                    style={{backgroundColor: company_color}}
                    role="img"
                    aria-label={company_name}
                    title={company_name}
                />
            )}
        </div>
    );
}

function RelatedBidLinks({bidIds = []}) {
    if (bidIds.length === 0) return null;

    return (
        <Dropdown
            menu={{
                items: [
                    {key: 'title', label: 'Связанные заявки', disabled: true},
                    {type: 'divider'},
                    ...bidIds.map(id => ({
                        key: id,
                        label: <Link to={`/bids/${id}`} target="_blank" rel="noopener noreferrer">№{id}</Link>,
                        icon: <InboxStackIcon height={18} aria-hidden="true" />,
                    })),
                ],
                style: {maxHeight: 280, overflowY: 'auto'},
            }}
            placement="bottom"
            trigger={['hover', 'click']}
        >
            <button
                className="sa-col-with-menu sa-project-bids-trigger"
                type="button"
                aria-label={`Связанные заявки: ${bidIds.length}`}
                aria-haspopup="menu"
            >
                <InboxStackIcon height={18} aria-hidden="true" />
                <Tag color="geekblue">{bidIds.length > 999 ? '999+' : bidIds.length}</Tag>
            </button>
        </Dropdown>
    );
}

const columns = [
    {title: 'id', field: 'id', filterType: 'id', render: (_, project) => <ProjectId {...project} />},
    {title: 'Проект', field: 'name', href: projectEditorPath, openInNewTab: true},
    {
        title: 'Организация',
        field: 'organization_name',
        href: (row) => `/orgs/${row.organization_id}?tab=p`,
    },
    {title: 'Адрес', field: 'address'},
    {
        title: 'Автор',
        field: 'author',
        filterKey: 'author_id',
        filterType: 'author',
        render: (author) => (
            <span className="sa-project-list-value" title={FullNameText(author).trim() || undefined}>
                {displayText(ShortName(author?.surname, author?.name, author?.secondname)?.trim())}
            </span>
        ),
    },
    {title: 'Заказчик', field: 'customer'},
    {title: 'Этап', field: 'stage'},
    {
        title: 'Дата начала',
        field: 'start_date',
        filterType: 'date',
        format: (date) => date && dayjs(date).format('DD.MM.YYYY'),
    },
    {
        title: 'Связанные заявки',
        field: 'bid_ids',
        filterKey: 'bid_id',
        filterType: 'id',
        icon: InboxStackIcon,
        render: (bidIds) => <RelatedBidLinks bidIds={bidIds} />,
    },
];
const filterKeys = ['search_all', ...columns.map(({field, filterKey = field}) => filterKey)];
const sortKeys = new Set(columns.map(({field}) => field));

function readSortOrders(sortParam) {
    const directions = new Map();
    for (const entry of sortParam.split(',')) {
        const [key, direction] = entry.split(':');
        if (sortKeys.has(key) && (direction === 'asc' || direction === 'desc')) directions.set(key, direction);
    }
    return Array.from(directions, ([key, direction]) => ({key, order: direction === 'asc' ? 2 : 1}));
}

function renderProjectFilter({title, filterType}, value, onChange, authorOptions, authorsLoading) {
    if (filterType === 'author') {
        return (
            <Select
                aria-label={title}
                value={value || undefined}
                options={authorOptions}
                onChange={selected => onChange(selected ?? '')}
                loading={authorsLoading}
                popupMatchSelectWidth={false}
                showSearch
                optionFilterProp="label"
                allowClear
            />
        );
    }

    if (filterType === 'date') {
        const date = dayjs(value);
        return (
            <DatePicker
                aria-label={title}
                value={date.isValid() ? date : null}
                format="DD.MM.YYYY"
                allowClear
                onChange={selected => onChange(selected?.format('YYYY-MM-DD') ?? '')}
            />
        );
    }

    const isId = filterType === 'id';
    return (
        <Input
            aria-label={title}
            value={value}
            inputMode={isId ? 'numeric' : undefined}
            maxLength={isId ? 10 : 250}
            allowClear
            onChange={({target}) => onChange(isId ? target.value.replace(/\D/g, '').replace(/^0+/, '') : target.value)}
        />
    );
}

function ProjectSidebarFilters({renderFilter}) {
    return (
        <section className="sa-org-sidebar-filters" aria-labelledby="project-filters-heading" id="project-filters-panel">
            <div className="sa-org-sidebar-heading" id="project-filters-heading">Фильтры проектов</div>
            <div className="sider-body sider-body-filters">
                {columns.map(column => (
                    <div className="sider-unit" key={column.field}>
                        <div className="sider-unit-title">{column.title}</div>
                        <div className="sider-unit-control">{renderFilter(column)}</div>
                    </div>
                ))}
            </div>
        </section>
    );
}

function ProjectTable({projects, loading, isError, renderFilter, sortOrders, onSort, onOpenProject}) {
    const openRow = (event, project) => {
        if (!event.currentTarget.contains(event.target) || event.target.closest('a, button, input, [role="menuitem"]')) return;
        onOpenProject(project);
    };

    return (
        <div className="sa-table-box sa-project-list-table" role="table" aria-label="Проекты" aria-busy={loading}>
            <div className="sa-table-box-header" role="rowgroup">
                <div className="sa-table-box-row sa-table-box-row-header sa-project-list-row" role="row">
                    {columns.map(column => {
                        const {title, field, icon: Icon} = column;
                        return (
                            <div className="sa-table-box-cell" role="columnheader" aria-label={title} key={field}>
                                <TableHeaderFilter
                                    label={title}
                                    icon={Icon ? <Icon height="1em" aria-hidden="true" /> : undefined}
                                    sortKey={field}
                                    sortOrders={sortOrders}
                                    onSort={onSort}
                                >
                                    {renderFilter(column)}
                                </TableHeaderFilter>
                            </div>
                        );
                    })}
                </div>
            </div>
            <div className="sa-table-box-stack" role="rowgroup">
                {loading ? Array.from({length: 20}, (_, index) => (
                    <div className="sa-table-box-row sa-project-list-row sa-org-skeleton-row" key={index} aria-hidden="true">
                        {columns.map(({field}) => (
                            <div className="sa-table-box-cell" key={field}><Skeleton.Input active size="small" block /></div>
                        ))}
                    </div>
                )) : projects.map((project) => (
                    <div
                        className="sa-table-box-row sa-project-list-row sa-project-list-data-row"
                        role="row"
                        key={project.id}
                        tabIndex={0}
                        onDoubleClick={event => openRow(event, project)}
                        onKeyDown={event => {
                            if (event.key === 'Enter') openRow(event, project);
                        }}
                    >
                        {columns.map(({field, href, format, render, openInNewTab}) => {
                            const value = displayText(format ? format(project[field]) : project[field]);
                            return (
                                <div className="sa-table-box-cell" role="cell" key={field}>
                                    {render ? render(project[field], project) : (
                                        <span className="sa-project-list-value" title={String(value)}>
                                            {href ? (
                                                <Link
                                                    to={href(project)}
                                                    target={openInNewTab ? '_blank' : undefined}
                                                    rel={openInNewTab ? 'noopener noreferrer' : undefined}
                                                    onClick={openInNewTab ? (event) => {
                                                        if (event.detail > 1) event.preventDefault();
                                                    } : undefined}
                                                >
                                                    {value}
                                                </Link>
                                            ) : value}
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                ))}
            </div>
            {!loading && !isError && projects.length === 0 && <Empty description="Проекты не найдены" />}
        </div>
    );
}

function ProjectList({scope, user}) {
    const orgsHref = useHref('/orgs');
    const [searchParams, setSearchParams] = useSearchParams();
    const [filtersOpen, setFiltersOpen] = useState(false);
    const scrollArea = useRef(null);
    const pageParam = Number(searchParams.get('page'));
    const sizeParam = Number(searchParams.get('per_page'));
    const page = Number.isSafeInteger(pageParam) && pageParam > 0 ? pageParam : 1;
    const pageSize = PAGE_SIZES.includes(sizeParam) ? sizeParam : DEFAULT_PAGE_SIZE;
    const sortParam = searchParams.get('sort') ?? '';
    const sortOrders = readSortOrders(sortParam);
    const appliedFilters = new URLSearchParams(filterKeys.flatMap(key => {
        const value = searchParams.get(key)?.trim();
        return value ? [[key, value]] : [];
    })).toString();
    const [filterState, setFilterState] = useState(() => ({
        source: appliedFilters,
        values: Object.fromEntries(new URLSearchParams(appliedFilters)),
    }));
    if (filterState.source !== appliedFilters) {
        setFilterState({source: appliedFilters, values: Object.fromEntries(new URLSearchParams(appliedFilters))});
    }
    const filters = filterState.values;
    const filterQuery = new URLSearchParams(filterKeys.flatMap(key => {
        const value = filters[key]?.trim();
        return value ? [[key, value]] : [];
    })).toString();
    const filtersPending = filterQuery !== appliedFilters;
    const userId = String(user.id);
    const myProjects = filters.author_id === userId;

    useEffect(() => {
        if (!filtersPending) return;
        const timeout = setTimeout(() => {
            setSearchParams(previous => {
                const params = new URLSearchParams(previous);
                params.delete('page');
                for (const key of filterKeys) params.delete(key);
                for (const [key, value] of new URLSearchParams(filterQuery)) params.set(key, value);
                return params;
            }, {replace: true});
        }, 350);
        return () => clearTimeout(timeout);
    }, [filterQuery, filtersPending, setSearchParams]);

    useEffect(() => {
        if (scrollArea.current) scrollArea.current.scrollTop = 0;
    }, [page, pageSize, appliedFilters, sortParam]);

    const {data, isPending, isPlaceholderData, isError, refetch} = useQuery({
        queryKey: ['organization-project-list', scope, page, pageSize, appliedFilters, sortOrders],
        queryFn: ({signal}) => PROD_AXIOS_INSTANCE.get(`${ROUTE_PREFIX}/sales/v2/projects`, {
            params: {
                page,
                per_page: pageSize,
                ...Object.fromEntries(new URLSearchParams(appliedFilters)),
                sort_orders: sortOrders.map(({key, order}) => ({key, order: order === 2 ? 'asc' : 'desc'})),
            },
            signal,
        }).then(response => response.data),
        enabled: !filtersPending,
        placeholderData: keepPreviousData,
        retry: false,
    });
    const {data: authors = [], isPending: authorsLoading} = useQuery({
        queryKey: ['bid-list-users', scope],
        queryFn: ({signal}) => getBidListFilters(signal).then(filters => filters?.managers ?? []),
        staleTime: 60_000,
        retry: false,
    });
    const authorOptions = authors.map(author => ({
        value: String(author.id),
        label: author.name?.trim() || `№${author.id}`,
    }));
    if (!authorOptions.some(author => author.value === userId)) {
        authorOptions.unshift({value: userId, label: FullNameText(user).trim() || 'Текущий пользователь'});
    }

    const lastPage = Math.max(1, Math.ceil((data?.total ?? 0) / pageSize));
    useEffect(() => {
        if (data && !filtersPending && !isPlaceholderData && page > lastPage) {
            const params = new URLSearchParams(searchParams);
            if (lastPage === 1) params.delete('page');
            else params.set('page', String(lastPage));
            setSearchParams(params, {replace: true});
        }
    }, [data, filtersPending, isPlaceholderData, lastPage, page, searchParams, setSearchParams]);

    const changeFilters = (values) =>
        setFilterState(current => ({...current, values: {...current.values, ...values}}));

    const changeSort = (key, order) => {
        const next = sortOrders.filter(sort => sort.key !== key);
        if (order) next.push({key, order});
        const params = new URLSearchParams(searchParams);
        params.delete('page');
        if (next.length) {
            params.set('sort', next.map(sort => `${sort.key}:${sort.order === 2 ? 'asc' : 'desc'}`).join(','));
        } else {
            params.delete('sort');
        }
        setSearchParams(params, {replace: true});
    };

    const resetFiltersAndSort = () => {
        setFilterState(current => ({...current, values: {}}));
        const params = new URLSearchParams(searchParams);
        params.delete('page');
        params.delete('sort');
        for (const key of filterKeys) params.delete(key);
        setSearchParams(params, {replace: true});
    };
    const resetLabel = sortOrders.length ? 'Сбросить фильтры и сортировку' : 'Сбросить все фильтры';

    const renderFilter = (column) => {
        const key = column.filterKey ?? column.field;
        return renderProjectFilter(column, filters[key] ?? '', value => changeFilters({[key]: value}),
            authorOptions, authorsLoading);
    };

    const changePage = (nextPage, nextPageSize) => {
        const params = new URLSearchParams(searchParams);
        if (nextPage === 1 || nextPageSize !== pageSize) params.delete('page');
        else params.set('page', String(nextPage));
        if (nextPageSize === DEFAULT_PAGE_SIZE) params.delete('per_page');
        else params.set('per_page', String(nextPageSize));
        setSearchParams(params);
    };

    const openProject = (project) => window.open(projectEditorPath(project, orgsHref), '_blank', 'noopener,noreferrer');

    return (
        <main className={`app-page sa-org-list-page${filtersOpen ? ' sa-filer-opened' : ''}`}>
            <header className="sa-list-header sa-project-list-header">
                <h1 className="sa-header-label">Проекты</h1>
                <div className="sa-project-list-actions">
                    <Space.Compact className="sa-project-filter-controls">
                        <Button
                            type="primary"
                            icon={<FilterOutlined />}
                            className="sa-project-filter-toggle"
                            aria-expanded={filtersOpen}
                            aria-controls={filtersOpen ? 'project-filters-panel' : undefined}
                            onClick={() => setFiltersOpen(open => !open)}
                        >
                            Фильтры
                        </Button>
                        {(sortOrders.length > 0 || Object.values(filters).some(Boolean)) && (
                            <Tooltip title={resetLabel}>
                                <Button
                                    color="danger"
                                    variant="solid"
                                    className="sa-project-filter-reset"
                                    icon={<CloseOutlined />}
                                    aria-label={resetLabel}
                                    onClick={resetFiltersAndSort}
                                />
                            </Tooltip>
                        )}
                    </Space.Compact>
                    <Tooltip title="Мои проекты">
                        <Button
                            className="sa-project-my-filter"
                            color="default"
                            variant={myProjects ? 'solid' : 'filled'}
                            icon={<UserOutlined />}
                            aria-label="Мои проекты"
                            aria-pressed={myProjects}
                            onClick={() => changeFilters({author_id: myProjects ? '' : userId})}
                        />
                    </Tooltip>
                </div>
                <Input
                    className="sa-org-global-search sa-project-global-search"
                    placeholder="Поиск по всем параметрам"
                    aria-label="Поиск по всем параметрам"
                    value={filters.search_all ?? ''}
                    onChange={event => changeFilters({search_all: event.target.value})}
                    maxLength={250}
                    allowClear
                />
            </header>
            <Layout className="sa-org-list-layout sa-project-list-layout" hasSider={filtersOpen}>
                {filtersOpen && (
                    <Layout.Sider width={300} theme="light">
                        <ProjectSidebarFilters renderFilter={renderFilter} />
                    </Layout.Sider>
                )}
                <div className="sa-org-list-content">
                    {isError && !filtersPending && (
                        <Alert
                            type="error"
                            showIcon
                            message="Не удалось загрузить проекты"
                            action={<Button size="small" onClick={() => refetch()}>Повторить</Button>}
                        />
                    )}
                    <div className="sa-org-table-shell">
                        <div className="sa-org-table-scroll-area" ref={scrollArea}>
                            <ProjectTable
                                projects={data?.data ?? []}
                                loading={filtersPending || isPending || isPlaceholderData}
                                isError={isError}
                                renderFilter={renderFilter}
                                sortOrders={sortOrders}
                                onSort={changeSort}
                                onOpenProject={openProject}
                            />
                        </div>
                    </div>
                    <div className="sa-org-list-pagination">
                        <div className="sa-flex-space">
                            <div className="sa-flex-gap">
                                <Pagination
                                    current={page}
                                    pageSize={pageSize}
                                    total={data?.total ?? 0}
                                    showSizeChanger
                                    showQuickJumper
                                    pageSizeOptions={PAGE_SIZES}
                                    onChange={changePage}
                                    locale={{...ANTD_PAGINATION_LOCALE, jump_to: 'Перейти', page: 'Страница'}}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </Layout>
        </main>
    );
}

export default function ProjectListPage({userdata}) {
    const user = userdata?.user;
    if (!user) return null;
    const scope = [user.id, user.active_company, user.sales_role].join(':');
    return <ProjectList key={scope} scope={scope} user={user} />;
}
