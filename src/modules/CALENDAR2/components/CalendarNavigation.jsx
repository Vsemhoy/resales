/**
 * CalendarNavigation.jsx
 * 
 * Навигация по календарю
 * 
 * [Фильтры] [Сегодня]      ◀ Декабрь 2025 ▶      [День][Неделя][Месяц]
 */

import React from 'react';
import { Button, DatePicker, Segmented } from 'antd';
import { CaretLeftFilled, CaretRightFilled, FilterOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { VIEW_MODES, VIEW_MODE_LABELS } from './hooks/UseCalendarFilters';

const CalendarNavigation = ({
  viewMode,
  periodTitle,
  selectedDate,
  onViewModeChange,
  onDateChange,
  onPrev,
  onNext,
  onToday,
  filtersVisible,
  onToggleFilters,
}) => {
  
  // Опции для Segmented
  const viewOptions = [
    { value: VIEW_MODES.DAY, label: VIEW_MODE_LABELS[VIEW_MODES.DAY] },
    { value: VIEW_MODES.WEEK, label: VIEW_MODE_LABELS[VIEW_MODES.WEEK] },
    { value: VIEW_MODES.MONTH, label: VIEW_MODE_LABELS[VIEW_MODES.MONTH] },
    // { value: VIEW_MODES.QUARTER, label: VIEW_MODE_LABELS[VIEW_MODES.QUARTER] },
  ];

  const pickerByViewMode = {
    [VIEW_MODES.DAY]: 'date',
    [VIEW_MODES.WEEK]: 'week',
    [VIEW_MODES.MONTH]: 'month',
    [VIEW_MODES.QUARTER]: 'quarter',
  };

  const handleDateChange = (date) => {
    if (date) {
      onDateChange(date);
    }
  };

  const dateLabel = viewMode === VIEW_MODES.DAY ? selectedDate.format('DD.MM.YYYY') : periodTitle;
  const isToday = selectedDate.isSame(dayjs(), 'day');

  return (
    <div className="calendar-navigation" role="group" aria-label="Навигация календаря">
      <div className="calendar-nav-actions">
        <Button
          type="primary"
          className="calendar-nav-filter-button"
          icon={<FilterOutlined aria-hidden="true" />}
          aria-expanded={filtersVisible}
          aria-controls={filtersVisible ? 'calendar-filters-panel' : undefined}
          onClick={onToggleFilters}
        >
          Фильтры
        </Button>
        <Button color="default" variant="filled" className="calendar-nav-today" onClick={onToday}>Сегодня</Button>
      </div>

      {/* Навигация по периоду */}
      <div className="calendar-nav-period">
        <Button
          type="text"
          icon={<CaretLeftFilled />}
          onClick={onPrev}
          className="calendar-nav-arrow"
          aria-label="Предыдущий период"
        />
        
        <DatePicker
          key={viewMode}
          className={`calendar-nav-datepicker calendar-nav-datepicker--${viewMode}`}
          value={selectedDate}
          picker={pickerByViewMode[viewMode]}
          format={() => dateLabel}
          aria-label="Выбрать дату"
          allowClear={false}
          inputReadOnly
          variant="borderless"
          placeholder={dateLabel}
          onChange={handleDateChange}
        />
        <span
          className="calendar-nav-today-dot"
          title={isToday ? 'Сегодня' : undefined}
          aria-hidden="true"
          hidden={!isToday}
        />
        <Button
          type="text"
          icon={<CaretRightFilled />}
          onClick={onNext}
          className="calendar-nav-arrow"
          aria-label="Следующий период"
        />
      </div>

      <div className="calendar-nav-modes">
        <Segmented
          aria-label="Вид календаря"
          value={viewMode}
          onChange={onViewModeChange}
          options={viewOptions}
        />
      </div>
    </div>
  );
};

export default CalendarNavigation;
