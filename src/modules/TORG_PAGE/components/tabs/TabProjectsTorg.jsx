import React, { useEffect, useState } from 'react';
import { PROD_AXIOS_INSTANCE } from '../../../../config/Api';
import {CSRF_TOKEN, PRODMODE, ROUTE_PREFIX} from '../../../../config/config';
import dayjs from 'dayjs';
import { Alert, Button, Empty, Pagination, Spin } from 'antd';
import { ANTD_PAGINATION_LOCALE } from '../../../../config/Localization';
import { PlusOutlined } from '@ant-design/icons';
import { MODAL_PROJECTS_LIST } from '../../../ORG_LIST/components/mock/MODALPROJECTSTABMOCK';
import ProjectTabSectionTorg from '../sections/ProjectTabSectionTorg';
import { getProjectInfo } from '../../../BID_PAGE/api/bids.api';

const TabProjectsTorg = (props) => {

  const canEditProject = (item) => {
    const userId = Number(props.userdata?.user?.id);
    return userId > 0 && [
      item.author_id,
      item.curator?.id ?? item.id8staff_list,
      props.main_data?.curator?.id ?? props.main_data?.id8staff_list,
    ].some((id) => Number(id) === userId);
  };

  /**
   * Как только таб становится активным и у нас установлено orgId, мы загружаем в него данные один раз
   */
  const [isTabActive, setIsTabActive] = useState(false);

  /**
   * При сбросе orgId мы перегружаем данные
  */
 const [editMode, setEditMode] = useState(false); // true|false - режим редактирования

  /**
   * При сбросе orgId мы перегружаем данные
   */
  const [orgId, setOrgId] = useState(null);
  const [selects, setSelects] = useState(null); // Данные для селектов

  /**
   * Массив с основными объектами, которые внутри можно изменять
   */
  const [baseData, setBaseData] = useState([]);
  /**
   * Массив с оригиналами объкектов, которые не меняются и используются для сравнения
   */
  const [originalData, setOriginalData] = useState([]);
  /**
   * Массив с временными, новыми объектами, которые добавляются, меняются, удаляются, но очищаются при смене орг-ИД
   */
  const [tempData, setTempData] = useState([]);

  const [currentPage, setCurrentPage] = useState(1);
  const [onPage, setOnPage] = useState(50);
  const [total, setTotal] = useState(1);
  const [loading, setLoading] = useState(false);
  const [newLoading, setNewLoading] = useState(false);
  const [projectLoadError, setProjectLoadError] = useState(false);
  const {project_id: focusedProjectId, on_edit_focused_project: openFocusedEditor} = props;


  const [userdata, setUserData] = useState(null);

  const [orgContacts, setOrgContacts] = useState([]);

  // ██    ██ ███████ ███████ 
  // ██    ██ ██      ██      
  // ██    ██ █████   █████   
  // ██    ██ ██      ██      
  //  ██████  ██      ██      



  useEffect(() => {
    setUserData(props.userdata)
  }, [props.userdata]);

  /**
   * Смена или сброс на ноль/нулл org_id приводит к перегрузке формы + загрузке данных с сервака/очистке временных массивов
   */
  useEffect(() => {
    if (props.org_id){
      setTempData([]);
      setEditMode(props.edit_mode);
    } else {
      // Если нет айдишника, формы не активны
      setEditMode(false);
    }
    setOrgId(props.org_id);
    
  }, [props.org_id]);


  // Перегрузка данных при смене айдишника
  useEffect(() => {
    if (orgId){
      setLoading(true);
      if (focusedProjectId) {
        const controller = new AbortController();
        setBaseData([]);
        setProjectLoadError(false);
        getProjectInfo(focusedProjectId, controller.signal)
          .then((response) => {
            if (controller.signal.aborted) return;
            const project = response?.content?.project;
            if (!project || Number(project.id) !== focusedProjectId ||
                Number(project.id_orgs) !== Number(orgId) || Number(project.deleted) !== 0) {
              setProjectLoadError(true);
              return;
            }
            setOriginalData([JSON.parse(JSON.stringify(project))]);
            setBaseData([project]);
          })
          .catch(() => {
            if (!controller.signal.aborted) setProjectLoadError(true);
          })
          .finally(() => {
            if (!controller.signal.aborted) setLoading(false);
          });
        return () => controller.abort();
      }
      setProjectLoadError(false);
      const timer = setTimeout(() => {
        get_projects_data_action();
      }, 1000);
		return () => clearTimeout(timer);
    };
  }, [orgId, currentPage, onPage, focusedProjectId]);

  const focusedProject = focusedProjectId && baseData.find(item => Number(item.id) === focusedProjectId);
  const canOpenFocusedEditor = Boolean(props.active_tab && props.main_data?.id &&
    focusedProject && canEditProject(focusedProject));
  useEffect(() => {
    if (canOpenFocusedEditor) openFocusedEditor?.(focusedProjectId);
  }, [canOpenFocusedEditor, focusedProjectId, openFocusedEditor]);


  // Сброс временных при входе в режим редактирования
  useEffect(() => {
    setEditMode(props.edit_mode);
    // Режим редактирования управляется снаружи
    // Но при отсутствии ID, устанавливает false, чтобы
    // юзер ничего не менял в форме
    if (!props.edit_mode){
      setTempData([]);
    }
  }, [props.edit_mode]);
  // Сигнал восстановления из лога
  useEffect(() => {
    if (!props.pending_restore?.length) return;

    const isNew = (item) => String(item?.id ?? '').startsWith('new_');

    // Новые записи (new_xxx) → в tempData (секция "только что добавленных")
    const newItems = props.pending_restore.filter(isNew);
    if (newItems.length) setTempData(newItems);

    // Существующие отредактированные (числовые ID) → мёрджим в baseData
    const updatedItems = props.pending_restore.filter(item => !isNew(item));
    if (updatedItems.length) {
      setBaseData(prev => prev.map(item => {
        const restored = updatedItems.find(u => String(u.id) === String(item.id));
        return restored ? { ...item, ...restored } : item;
      }));
    }

    props.on_pending_restore_done?.();
  }, [props.pending_restore]);



  useEffect(() => {
    if (props.selects){
      setSelects(props.selects);
    }
  }, [props.selects]);

  useEffect(() => {
    setIsTabActive(props.active_tab);
    if (props.active_tab && editMode){
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [props.active_tab]);


  useEffect(() => {
    if (props.main_data?.contacts){
      setOrgContacts(props.main_data.contacts);
    } else {
      setOrgContacts([]);
    }

  }, [props.main_data]);

  // ██    ██ ███████ ███████       ██   ██ 
  // ██    ██ ██      ██             ██ ██  
  // ██    ██ █████   █████   █████   ███   
  // ██    ██ ██      ██             ██ ██  
  //  ██████  ██      ██            ██   ██ 

    // ------------------------------------------------------------------- //

  // ███████ ███████ ████████  ██████ ██   ██ 
  // ██      ██         ██    ██      ██   ██ 
  // █████   █████      ██    ██      ███████ 
  // ██      ██         ██    ██      ██   ██ 
  // ██      ███████    ██     ██████ ██   ██ 

const get_projects_data_action = async () => {
  if (PRODMODE){
    setLoading(true);
    try {
      let response = await PROD_AXIOS_INSTANCE.post(`${ROUTE_PREFIX}/sales/v2/orglist/` + orgId + '/p', {
          data: {
            page: currentPage,
            limit: onPage,
          },
          _token: CSRF_TOKEN,
        });
        if (response.data && response.data.content) {
          setOriginalData(JSON.parse(JSON.stringify(response.data.content.projects)));
          setBaseData(response.data.content.projects);
          setTotal(response.data.total);
          setLoading(false);
        }
      } catch (e) {
      } finally {
        setTimeout(() => {
          setLoading(false);
        }, 1000);
      }
    } else {
      setOriginalData(JSON.parse(JSON.stringify(MODAL_PROJECTS_LIST.projects)));
      setBaseData(MODAL_PROJECTS_LIST.projects);
    }
    setLoading(false);

  };

  // ███████ ███████ ████████  ██████ ██   ██       ██   ██ 
  // ██      ██         ██    ██      ██   ██        ██ ██  
  // █████   █████      ██    ██      ███████ █████   ███   
  // ██      ██         ██    ██      ██   ██        ██ ██  
  // ██      ███████    ██     ██████ ██   ██       ██   ██ 

  // ------------------------------------------------------------------- //


  const MAKE_BLANK = () => {
     setNewLoading(true);
          setTimeout(() => {
            let spawn = {
                    command: "create",
                    id:
                      "new_" +
                      dayjs().unix() +
                      dayjs().millisecond() +
                      tempData.length,
                    id_orgs: props.org_id,
                    id8staff_list: userdata.user.id,
                    date: dayjs().format("YYYY-MM-DD HH:mm:ss"), //"2016-09-04T21:00:00.000000Z",
                    id8an_projecttype: 0,
                    name: "",
                    equipment: "",
                    customer: "",
                    address: "",
                    stage: "",
                    contactperson: "",
                    cost: "",
                    bonus: "",
                    comment: "",
                    typepaec: "",
                    deleted: 0,
                    date_end: null,
                    erector_id: null,
                    linkbid_id: [],
                    date_create: dayjs().unix(),
                    id_company: userdata.user.active_company,
                    created_at: dayjs().format("YYYY-MM-DD HH:mm:ss"),
                    //author_id: userdata.user.id,
                    curator: {
                      id: userdata.user.id,
                      surname: userdata?.user.surname,
                      name: userdata?.user.name,
                      secondname: userdata?.user.secondname,
                    },
                    author_id : userdata.user.id,
                    author: userdata.user.id
                  };
      
                setTempData(prevItems => [spawn, ...prevItems]);
                // console.log(spawn);
              }, 460);
      setTimeout(() => {
        setNewLoading(false);
      }, 500);
  }

  const handleDeleteNewItem = (id) => {
    setNewLoading(true);
    setTempData(tempData.filter((item)=> item.id !== id));
    if (props.on_delete_section){
      props.on_delete_section('notes', id);
    };
      setTimeout(() => {
        setNewLoading(false);
      }, 500);
  };


  return (
    <div className={`${isTabActive ? '' : 'sa-orgpage-tab-hidder'}`}>

        <Spin spinning={loading}>
					<div className={'sa-orgtab-container'}>
						<div className={'sa-pa-6 sa-flex-space'} style={{ paddingTop: '9px' }}>
							<div>
								{editMode && !focusedProjectId && (
									<Button
										type={'primary'}
										icon={<PlusOutlined />}
										onClick={MAKE_BLANK}
										disabled={tempData.length > 7 || newLoading}
									>
										Cоздать Проект
									</Button>
								)}
							</div>
						</div>
            <div className={'sa-orgpage-tab-container'}>
            <Spin spinning={newLoading}>
              {tempData && tempData.length > 0 && (
                <div className='sa-org-temp-stack-collapse'>
                  <div className={'sa-org-temp-stack-collapse-header'}>Новые проекты</div>
                  {tempData.map((item)=>(
                    <ProjectTabSectionTorg
                      edit_mode={editMode}
                      can_edit_project={true}
                      collapsed={false}
                      org_id={orgId}
                      data={item}
                      key={ "prototas_n_" +  item.id }
                      on_delete={handleDeleteNewItem}
                      // on_change={props.on_change_section}
                      allow_delete={true}
                      selects={selects}
                      org_contacts={orgContacts}
                      user_data={userdata}
                      on_collect={(payload)=>{props.on_change_section('projects', payload.id, payload)}}
                      />
                  ))}
                </div>
              )}</Spin>
              {baseData && baseData.length > 0 && (
                <div className='sa-org-stack-collapse'>
                  
                  {baseData.map((item)=>(
                    <ProjectTabSectionTorg
                      edit_mode={editMode && canEditProject(item)}
                      can_edit_project={canEditProject(item)}
                      org_id={orgId}
                      data={item}
                      collapsed={Number(item.id) !== focusedProjectId}
                      key={ "prototas_" +  item.id }
                      // on_change={props.on_change_section}
                      // on_delete={handleDeleteNewItem}
                      on_collect={(payload)=>{props.on_change_section('projects', payload.id, payload)}}
                      selects={selects}
                      org_contacts={orgContacts}
                      user_data={userdata}
                      />
                  ))}
                </div>
              )}
              {projectLoadError && <Alert type="error" showIcon message="Не удалось открыть проект" />}
              {!loading && !projectLoadError && baseData.length === 0 && tempData.length === 0 && (
                <Empty />
              )}
            </div>
						{!focusedProjectId && <div className="ui-pagination sa-orgtab-pagination-bottom sa-orgpage-tab-pagination">
							<Pagination
								disabled={editMode}
								size={'small'}
								current={currentPage}
								pageSizeOptions={[50, 100]}
								defaultPageSize={onPage}
								locale={ANTD_PAGINATION_LOCALE}
								showQuickJumper
								total={total}
								onChange={(ev, on) => {
									if (ev !== currentPage) setCurrentPage(ev);
									if (on !== onPage) setOnPage(on);
								}}
							/>
						</div>}
					</div>
				</Spin>



    </div>
  );
};

export default TabProjectsTorg;
