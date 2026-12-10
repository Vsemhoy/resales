import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import { Button, DatePicker, Space } from 'antd';
import ruRU from 'antd/es/date-picker/locale/ru_RU';
import dayjs from 'dayjs';

const moscowDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow' });

export function getMoscowToday() {
    return dayjs(moscowDate.format());
}

export default function AdministrationDatePicker({ id, value, onChange }) {
    const today = getMoscowToday();
    const nextDay = value.add(1, 'day');
    return (
        <Space.Compact className="sa-administration-date-picker" role="group" aria-label="Выбор дня">
            <Button icon={<LeftOutlined />} aria-label="Предыдущий день" title="Предыдущий день"
                onClick={() => onChange(value.subtract(1, 'day'))} />
            <DatePicker id={id} value={value} aria-label="Дата" locale={ruRU} format="DD.MM.YYYY"
                allowClear={false} disabledDate={(date) => date.isAfter(today, 'day')}
                onChange={(date) => { if (date) onChange(date); }} />
            <Button icon={<RightOutlined />} aria-label="Следующий день" title="Следующий день"
                disabled={nextDay.isAfter(today, 'day')} onClick={() => onChange(nextDay)} />
        </Space.Compact>
    );
}
