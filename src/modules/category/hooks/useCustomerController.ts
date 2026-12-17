import { message } from "antd";
import {
  useCreateUser,
  useDeleteUser,
  useGetUsers,
  useUpdateUser,
} from "./useQuaries";
import { showDeleteDoctorConfirm } from "../components/delete_confirm";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { DrawRequest, DrawResponse } from "../type";

export const useDrawCategoryController = () => {
  const { mutateAsync: deleteCategory } = useDeleteUser();
  const { mutateAsync: updateCategory, isPending: updateLoading } = useUpdateUser();
  const { mutateAsync: createCategory, isPending: createLoading } = useCreateUser();

  const [perPage, setPerPage] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [search, setSearch] = useState<string>("");
  const [date, setDate] = useState<string>("");
  const [viewMode, setViewMode] = useState<"list" | "grid">("grid");

  const params = {
    limit: perPage,
    page: currentPage,
    search: search,
    date,
  };

  const { data: drawCategories, isLoading } = useGetUsers(params);
  const navigate = useNavigate();

  // The live backend (GET /draw-category) returns ALL draws as
  // { drawCategories: [...] } with no `meta` and ignores page/limit.
  // Fall back to the array length for the total — otherwise total is 0,
  // the pager renders 0 pages, and only the first page of items is reachable.
  const drawCategoryList: any[] = Array.isArray(drawCategories?.drawCategories)
    ? drawCategories.drawCategories
    : Array.isArray(drawCategories?.data)
      ? drawCategories.data
      : [];
  const totalItems =
    drawCategories?.meta?.total ??
    (drawCategories as any)?.pagination?.total ??
    drawCategoryList.length;

  // Keep the current page in range (e.g. after deleting the last item
  // on a page). Only clamp once a response is present, so a refetch
  // triggered by a page change does not bounce the user back to page 1.
  useEffect(() => {
    if (!drawCategories) return;
    const maxPage = Math.max(1, Math.ceil(totalItems / perPage));
    if (currentPage > maxPage) setCurrentPage(maxPage);
  }, [drawCategories, totalItems, perPage, currentPage]);

  const handlePageChange = (page: number, pageSize: number) => {
    setCurrentPage(page);
    setPerPage(pageSize);
  };

  const handleSearch = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleDate = (value: string) => {
    setDate(value);
    setCurrentPage(1);
  };

  const handleDelete = (record: any) => {
    showDeleteDoctorConfirm(record, async () => {
      try {
        await deleteCategory(record?._id || record?.id);
        message.success("မဲအကြိမ်ရေကို အောင်မြင်စွာ ဖျက်လိုက်ပါပြီ။");
      } catch {
        message.error("မဲအကြိမ်ရေကို ဖျက်၍မရပါ၊ ထပ်မံကြိုးစားပေးပါ။");
      }
    });
  };

  const handleDetail = (id: string | number) => {
    navigate(`/draw-categories/${id}`);
  };

  const handleEdit = async (id: string, data: DrawRequest) => {
    try {
      await updateCategory({ id, data });
      return { success: true, message: "မဲအကြိမ်ရေ ပြင်ဆင်မှု အောင်မြင်ပါသည်။" };
    } catch (error: any) {
      return {
        success: false,
        message: error?.response?.data?.message || "မဲအကြိမ်ရေကို ပြင်ဆင်၍မရပါ။ ထပ်မံကြိုးစားပေးပါ။",
      };
    }
  };

  const handleCreate = async (data: DrawRequest) => {
    try {
      await createCategory(data);
      return { success: true, message: "မဲအကြိမ်ရေအသစ် ဖန်တီးမှု အောင်မြင်ပါသည်။" };
    } catch (error: any) {
      return {
        success: false,
        message: error?.response?.data?.message || "မဲအကြိမ်ရေအသစ် ဖန်တီး၍မရပါ။ ထပ်မံကြိုးစားပေးပါ။",
      };
    }
  };

  return {
    handleDelete,
    handleDetail,
    handleEdit,
    drawCategories,
    drawCategoryList,
    isLoading,
    totalItems,
    currentPage,
    perPage,
    viewMode,
    setViewMode,
    handlePageChange,
    updateLoading,
    handleCreate,
    createLoading,
    setSearch: handleSearch,
    setDate: handleDate,
  };
};

