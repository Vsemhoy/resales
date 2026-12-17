import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import './components/style/bugmodal.css';
import { Modal, Tabs, Table, Select, Button, Form, Input, Space, Tag, Tooltip, DatePicker, Pagination, Empty } from 'antd';
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';
import { PaperAirplaneIcon } from '@heroicons/react/24/outline';
import {CSRF_TOKEN, PRODMODE, ROUTE_PREFIX} from '../../../config/config';
import { PROD_AXIOS_INSTANCE } from '../../../config/Api';
import { BUGMODALMOCK } from './components/BUGMODALMOCK';
import { countBy, forIn } from 'lodash';
import { ANTD_PAGINATION_LOCALE } from '../../../config/Localization';
import dayjs from 'dayjs';
import HighlightText from '../../../components/helpers/HighlightText';
import HighlightTextBreaker from '../../../components/helpers/HighlightTextBreaker.jsx';
import TableHeaderFilter from '../../../components/template/TABLE/TableHeaderFilter';
import BugModalRow from './components/BugModalRow.jsx';
import { 
  CaretLeftOutlined, CaretRightOutlined, DownloadOutlined,
  DeleteOutlined, ReloadOutlined, CopyOutlined,
  ExclamationCircleOutlined, CheckCircleOutlined,
  SettingOutlined, DatabaseOutlined
} from '@ant-design/icons';
const { TabPane } = Tabs;
const { TextArea } = Input;



function BugFilter({ label, children }) {
  return (
    <div className="sa-table-filter-cell">
      <TableHeaderFilter label={label}>{children}</TableHeaderFilter>
    </div>
  );
}

function DateRangeFilter({ value, onChange, ...props }) {
  return (
    <DatePicker.RangePicker
      {...props}
      placeholder={[' ', ' ']}
      format="DD.MM.YYYY"
      value={value}
      onChange={(dates) => onChange(dates ?? [null, null])}
      allowClear
    />
  );
}

function BugModal(props) {

  const [userdata, setUserdata] = useState(props.userdata);
	const [visible, setVisible] = useState(false);
	const [bugReports, setBugReports] = useState([]);
	// const [loading, setLoading] = useState(true);
	const [currentPage, setCurrentPage] = useState(1);
	const [onPage, setOnPage] = useState(30);
	const [total, setTotal] = useState();
	const [sortBy, setSortBy] = useState(''); // column name to sort by
	const [order, setOrder] = useState('ascending'); // ascending or descending
	const [filterName, setFilterName] = useState(null); // filter value for the username column
	const formRef = React.useRef();

  const [isAdmin, setIsAdmin] = useState(false);

	const [form] = Form.useForm();
	const [mform] = Form.useForm();

  const [STARTMARK, setSTARTMARK] = useState(0);

  const [filterCreated,  setFilterCreated] = useState([null, null]);
  const [filterFinish,   setFilterFinish] = useState([null, null]);
  const [filterUserName, setFilterUserName] = useState(null);
  const [filterText,     setFilterText] = useState(null);
  const [filterComment,  setFilterComment] = useState(null);
  const [filterResult,   setFilterResult] = useState(null);
  const [filterStatus,   setFilterStatus] = useState(1);
  const [filterUserId,   setFilterUserId] = useState([]);
  const [filterId,   setFilterId] = useState(null);

  const [callToUnFocusOthers, setCallToUnFocusOthers] = useState(0);

  const [bugMultiCounter, setBugMultiCounter] = useState([0,0,0,0]);


  const [statusArray, setStatusArray] = useState([]);

  useEffect(() => {
    setUserdata(props.userdata);
    if (props.userdata?.user.is_admin){
      setIsAdmin(true);
    }
  }, [props.userdata]);

const statusConfig = {
    0: {
      id: 0,
      text: "Все",
      color: "default", // серый
      className: "status-created"
    },
    1: {
      id: 1,
      text: "Новая заявка",
      color: "default", // серый
      className: "status-created"
    },
    2: {
      id: 2,
      text: "Принята в работу",
      color: "processing", // синий (в Ant Design желтый - 'gold', но processing лучше выглядит)
      className: "status-in-progress"
    },
    3: {
      id: 3,
      text: "Решено",
      color: "success", // зеленый
      className: "status-completed"
    },
    4: {
      id: 4,
      text: "Отклонено",
      color: "error", // красный
      className: "status-rejected"
    },
    5: {
      id: 5,
      text: "В следующий пакет обновлений",
      color: "magenta",
      className: "status-nextpack"
    },
    6: {
      id: 6,
      text: "На согласовании",
      color: "orange",
      className: "status-discuss"
    },
  };

const getStatusConfig = () => {
  let arr =  Object.values(statusConfig);
  return arr;
};

useEffect(() => {
    let arr =  Object.values(statusConfig);
    setStatusArray(arr.filter((item)=> item.id !== 0));

    getStatusesAction();

  }, []);

// Компонент для отображения статуса с бейджем
  const StatusBadge = ( status ) => {
  

  const config = statusConfig[status] || statusConfig[1];
  
  return (
    <Tag
      color={config.color}
      className={`status-badge ${config.className}`}
style={{
      margin: 0,
      borderRadius: '12px',
      padding: '2px 8px',
      fontSize: '12px',
      fontWeight: 500,
      // Делаем блочным и разрешаем перенос
      display: 'inline-block',
      whiteSpace: 'normal',
      wordBreak: 'break-word',
      maxWidth: '100%', // важно, чтобы уважал ширину колонки
      textAlign: 'center'
    }}
    >
      {config.text}
    </Tag>
  );
};


  useEffect(() => {
  const timer = setTimeout(() => {
      getReportsAction()
		}, 1000);

		// Очищаем таймер, если эффект пересоздаётся (чтобы не было утечек)
		return () => clearTimeout(timer);
  }, [
    filterCreated, 
    filterFinish,  
    filterUserName,
    filterText,    
    filterComment,
    filterResult,
    filterStatus,  
    filterUserId, 
    onPage,
    currentPage,
    filterId
  ]);


	const handleTableChange = () => {};

	useEffect(() => {
		setVisible(props.visible);
	}, [props.visible]);


useEffect(() => {
  if (PRODMODE){
    getReportsAction();
  } else {
    setBugReports(BUGMODALMOCK);
  }

}, []);

useEffect(() => {
  if (PRODMODE && visible){
    getReportsAction();
  } else {
    // setBugReports(BUMMODALMOCK);
  }

}, [visible]);

  
    const writeReportAction = async (data) => {
      console.log('data', data)
      try {
        const format_data = {
          data: {content: data},
          _token: CSRF_TOKEN,
        };
        let response = await PROD_AXIOS_INSTANCE.post(`${ROUTE_PREFIX}/sales/bugs/report`, format_data);
        if (response) {
          getReportsAction();
          let nv = bugMultiCounter;
          nv[0] += data.length;
          setBugMultiCounter(nv);
        }
      } catch (e) {
        console.log(e);
      }
    };




  const getReportsAction = async () => {
      try {
			const obj = {
        content: filterText,
        comment: filterComment,
        result: filterResult,
        username: filterUserName,
        created_at: filterCreated,
        finished_at: filterFinish,
        user_ids: filterUserId,
        status: filterStatus ? filterStatus : null,
        id: filterId
      };

        const format_data = {
          data: {
          page: currentPage,
          pagesize: onPage,
          filters: obj,
          },
          _token: CSRF_TOKEN
          ,
        };
        let response = await PROD_AXIOS_INSTANCE.post(`${ROUTE_PREFIX}/sales/bugs/getreports`, format_data);
        if (response) {
          setBugReports(response.data.content?.page);
          setTotal(response.data.total);
          if (STARTMARK < 1){
            setBugMultiCounter([response.data.total, 0,0,0]);
            setSTARTMARK(STARTMARK + 1);
          }
          scrollToTop();
        }
      } catch (e) {
        console.log(e);
      }
    };

  const getStatusesAction = async () => {
      try {
			
        let response = await PROD_AXIOS_INSTANCE.post(`${ROUTE_PREFIX}/sales/bugs/getselects`, );
        if (response) {
          let narr = response.data.selects?.statuses;
     
          if (narr){
            narr.unshift(
                  {
                  id: 0,
                  text: "Все",
                  color: "default", // серый
                  className: "status-created"
                }
            )
            setStatusArray(narr);
          }
        }
      } catch (e) {
        console.log(e);
      }
    };

    // useEffect(() => {
    //   if (STARTMARK < 2){
    //     if (bugReports && bugReports.length > 0){
    //       let conter = [0,0,0,0];
    //       for (let i = 0; i < bugReports.length; i++) {
    //         const element = bugReports[i];
    //         if (element.status_id === 1) {
    //           conter[0]++;
    //         } else if (element.status_id === 2){
    //           conter[1]++;
    //         } else if (element.status_id === 3){
    //           conter[2]++;
    //         } else if (element.status_id === 4){
    //           conter[3]++;
    //         };
    //       }
    //       setBugMultiCounter(conter);
    //     }

    //     setSTARTMARK(STARTMARK + 1);
    //   }
    // }, [bugReports]);


    useEffect(() => {
          if (props.on_set_counts !== null){
            props.on_set_counts(bugMultiCounter);
          }
    }, [bugMultiCounter]);


	const onFinishSingle = (ee) => {
    if (ee.content){
      writeReportAction([ee]);
      form.resetFields();
    }
	};



  const onFinishMulti = (ee) => {
    let filtered = [];
    
    writeReportAction(ee.bugs.filter((item)=> item.content.trim() !== ""));
    mform.resetFields();
  }


  const scrollRef = useRef(null);

  const scrollToTop = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  };

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  };




//  ADMIN SECTION//  ADMIN SECTION
//  ADMIN SECTION//  ADMIN SECTION//  ADMIN SECTION//  ADMIN SECTION//  ADMIN SECTION/

  const onChangeStatus = (id, newstatus) => {

  }

    const onChangeComment = (id, newstext) => {
    
  }

  const onChangeResult = (id, newsresult) => {
    
  }

//  ADMIN SECTION//  ADMIN SECTION//  ADMIN SECTION//  ADMIN SECTION//  ADMIN SECTION
//  ADMIN SECTION//  ADMIN SECTION




	return (
		<div className="sa-bug-modal">
			<Modal
        keyboard={false}
				title=""
				open={visible}
				onCancel={() => props.onClose()} // call the parent's close function when user clicks Cancel button
				footer={null} // hide default modal footer buttons (Ok and Cancel)
				width='min(1600px, calc(100vw - 32px))'
				className="sa-bug-modal-oda"
				centered
			>
				<Tabs
					defaultActiveKey="1"
					className={'sa-bug-modal-tabs'}
				>
					{/* List of bug reports */}
					<TabPane tab="Список багов и обращений" key="1">
						{/* Search input for username column */}
						<div className="sa-bug-page-container-body">
              <div className="sa-bug-toolbar">
                <div>
                  <Pagination
										defaultPageSize={onPage}
										defaultCurrent={1}
										current={currentPage}
										total={total}
										onChange={setCurrentPage}
										showQuickJumper
										locale={ANTD_PAGINATION_LOCALE}
										size={'small' }
									/>
                  <span className="sa-bug-total">Всего найдено: {total ?? 0}</span>
                </div>
                <div>

                <Button
                icon={<ReloadOutlined />}
                  onClick={getReportsAction}
                >
                  Обновить
                </Button>

                <Button 
                  color="default" 
                  variant={
                    filterCreated[0] && filterCreated[1] && 
                    dayjs(filterCreated[0]).isSame(dayjs(), 'day') && 
                    dayjs(filterCreated[1]).isSame(dayjs().add(1,'day'), 'day') 
                    ? 'solid' : 'filled'
                  }
                  onClick={() => {
                    if (filterCreated[0] === null && filterCreated[1] === null) {
                      // Пусто -> установить сегодня
                      setFilterCreated([dayjs(), dayjs().add(1,'day')]);
                    } else if (
                      filterCreated[0] && filterCreated[1] && 
                      dayjs(filterCreated[0]).isSame(dayjs(), 'day') && 
                      dayjs(filterCreated[1]).isSame(dayjs().add(1,'day'), 'day')
                    ) {
                      // Уже сегодня -> очистить
                      setFilterCreated([null, null]);
                    } else {
                      // Другое значение -> установить сегодня
                      setFilterCreated([dayjs(), dayjs().add(1,'day')]);
                    }
                  }}
                >
                  Сегодня
                </Button>
                
                <Button 
                  color="default" 
                  variant={
                    filterCreated[0] && filterCreated[1] && 
                    dayjs(filterCreated[0]).isSame(dayjs().startOf('week').add(1,'day'), 'day') && 
                    dayjs(filterCreated[1]).isSame(dayjs().endOf('week').add(1,'day'), 'day') 
                    ? 'solid' : 'filled'
                  }
                  onClick={() => {
                    const startWeek = dayjs().startOf('week').add(1,'day');
                    const endWeek = dayjs().endOf('week').add(1,'day');
                    
                    if (filterCreated[0] === null && filterCreated[1] === null) {
                      setFilterCreated([startWeek, endWeek]);
                    } else if (
                      filterCreated[0] && filterCreated[1] && 
                      dayjs(filterCreated[0]).isSame(startWeek, 'day') && 
                      dayjs(filterCreated[1]).isSame(endWeek, 'day')
                    ) {
                      setFilterCreated([null, null]);
                    } else {
                      setFilterCreated([startWeek, endWeek]);
                    }
                  }}
                >
                  Эта неделя
                </Button>

                  <Button color="default" variant={filterUserId.length === 1 && filterUserId.includes(userdata?.user?.id) ? 'solid' : 'filled'}
                    onClick={()=>{
                      if (filterUserId.length === 0){
                        setFilterUserId([userdata?.user?.id]);
                      } else {
                        if (filterUserId.length === 1 && filterUserId.includes(userdata?.user?.id)){
                          setFilterUserId([]);
                        } else {
                          setFilterUserId([userdata?.user?.id]);
                        }
                      }
                    }}
                  >Мои заявки</Button>
                </div>
              </div>
              <div className="sa-bug-table-body-wrap" ref={scrollRef}>
                <div className="sa-bug-table-head">
                  <div className={isAdmin ? 'sa-bug-table-row-ext' : 'sa-bug-table-row'}>
                    <BugFilter label="№">
                      <Input value={filterId ?? ''} allowClear onChange={e => setFilterId(e.target.value)} />
                    </BugFilter>
                    <BugFilter label="Дата создания">
                      <DateRangeFilter value={filterCreated} onChange={setFilterCreated} />
                    </BugFilter>
                    <BugFilter label="Пользователь">
                      <Input value={filterUserName ?? ''} allowClear onChange={e => setFilterUserName(e.target.value || null)} />
                    </BugFilter>
                    <BugFilter label="Обращение">
                      <Input value={filterText ?? ''} allowClear onChange={e => setFilterText(e.target.value || null)} />
                    </BugFilter>
                    {isAdmin && (
                      <BugFilter label="Внутренний комментарий">
                        <Input value={filterComment ?? ''} allowClear onChange={e => setFilterComment(e.target.value || null)} />
                      </BugFilter>
                    )}
                    <BugFilter label="Ответ">
                      <Input value={filterResult ?? ''} allowClear onChange={e => setFilterResult(e.target.value || null)} />
                    </BugFilter>
                    <BugFilter label="Статус">
                      <Select
                        value={filterStatus}
                        onChange={setFilterStatus}
                        popupMatchSelectWidth={240}
                        options={getStatusConfig().map(({ id, text }) => ({ value: id, label: text }))}
                      />
                    </BugFilter>
                    <BugFilter label="Дата завершения">
                      <DateRangeFilter value={filterFinish} onChange={setFilterFinish} />
                    </BugFilter>
                  </div>
                </div>
                <div className={'sa-bug-table-body'}>
                {bugReports?.map((item) => (
                  <BugModalRow
                    key={'bima_tem_' + item.id}                // добавьте уникальный ключ
                    item={item}
                    isAdmin={isAdmin}
                    filterUserName={filterUserName}
                    filterText={filterText}
                    filterConnment={filterComment}
                    filterResult={filterResult}
                    StatusBadge={StatusBadge}
                    statuses={statusArray}
                    userdata={userdata}
                    on_focus_field={setCallToUnFocusOthers}
                    call_to_unfocus={callToUnFocusOthers}
                  />
                ))}
                {bugReports?.length === 0 && <Empty description="Обращений не найдено" />}
                </div>
              </div>
                <div className={'sa-bug-table-footer'}>
								<Form
									form={form}
									onFinish={onFinishSingle}
									layout="vertical"
									style={{ width: '100%' }}
                  
								>
									<div className={'sa-flex-space'}>
                  <div style={{ width: '100%' }}>
										<Form.Item
											name="content"
											rules={[
                        // { required: true, message: 'Поле обязательно'},
                        {  message: 'Минимум 12 знаков в сообщении', min: 12 }
                      
                      ]}
											style={{ width: '100%' }}
										>
											<TextArea
												autoSize={{ minRows: 2, maxRows: 6 }}
												placeholder="Введите описание бага..."
											/>
										</Form.Item></div>
										<Form.Item>
											<Button type="primary" htmlType="submit" title="Отправить обращение" aria-label="Отправить обращение">
												<PaperAirplaneIcon height={20} />
											</Button>
										</Form.Item>
									</div>
								</Form>
                </div>
						</div>
					</TabPane>

					{/* Form for adding a new bug report */}
					<TabPane tab="Форма заявки" key="2">
                <div className='sa-pa-12'>
                  <Form
                  form={mform}
                    name="dynamic_form_nest_item"
                    onFinish={onFinishMulti}
                    style={{ width: '100%' }}
                    autoComplete="off"
                  >
                    <Form.List name="bugs">
                      {(fields, { add, remove }) => (
                        <>
                          {fields.map(({ key, name, ...restField }) => (
                            <Space key={key} style={{ display: 'grid', marginBottom: 8, gridTemplateColumns: '1fr auto'  }} align="baseline">

                              

                              <Form.Item
                                name={[name, "content"]}
                                rules={[{  message: 'Минимум 12 знаков в сообщении', min: 12 }]}
                                style={{ width: '100%' }}
                              >
                                <TextArea
                                  autoSize={{ minRows: 2, maxRows: 6 }}
                                  placeholder="Введите описание бага..."
                                />
                              </Form.Item>

                            
                              <MinusCircleOutlined
                                style={{fontSize: '28px', padding: '12px'}}
                              onClick={() => remove(name)} />
                            </Space>
                          ))}
                          <Form.Item>
                            <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}>
                              Добавить поле
                            </Button>
                          </Form.Item>
                        </>
                      )}
                    </Form.List>
                    <Form.Item>
                      <Button type="primary" htmlType="submit">
                        Отправить <PaperAirplaneIcon height={20} />
                      </Button> 
                    </Form.Item>
                  </Form>

                </div>

          </TabPane>
				</Tabs>
			</Modal>
		</div>
	);
}

export default BugModal;
