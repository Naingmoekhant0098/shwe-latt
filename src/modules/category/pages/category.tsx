import DataTable from "../components/table";
import Breadcrumb from "../components/breadcrumb";
import { Space } from "antd";
import { useDrawCategoryController } from "../hooks/useCustomerController";
import CreateEditModel from "../components/model/create-edit";

function Category() {
  const {
    drawCategoryList,
    isLoading,
    totalItems,
    currentPage,
    perPage,
    handleDelete,
    handlePageChange,
  } = useDrawCategoryController();
  const breadCrumbData = [
    {
      title: "Dashboard",
      link: "/",
    },
    {
      title: "Category",
      link: "/categories",
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ display: "flex" }}>
      <Breadcrumb breadCrumbData={breadCrumbData} />
    
      <div className=" flex md:items-center justify-between">
        <div>
          <div className="font-semibold text-lg md:text-xl -mt-0.5"> ထီထွက်ရက်များ</div>
          <p className="text-sm text-gray-400 mt-1!">
            နောက်လာမည့် ထီရက်စွဲများ
          </p>
        </div>
        <CreateEditModel type="create" />
      </div>

      {
        <DataTable
          data={drawCategoryList || []}
          onDelete={handleDelete}
          isLoading={isLoading}
          pagination={{
            current: currentPage,
            pageSize: perPage,
            total: totalItems,
            onChange: handlePageChange,
            showSizeChanger: true,
          }}
        />
      }
    </Space>
  );
}

export default Category;
