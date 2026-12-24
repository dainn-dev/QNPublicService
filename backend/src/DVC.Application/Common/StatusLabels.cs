using DVC.Domain.Common;

namespace DVC.Application.Common;

/// <summary>Vietnamese status names used in user-facing notification text.</summary>
public static class StatusLabels
{
    public static string Of(ServiceRequestStatus status) => status switch
    {
        ServiceRequestStatus.Submitted => "Đã nộp",
        ServiceRequestStatus.Received => "Đã tiếp nhận",
        ServiceRequestStatus.Processing => "Đang xử lý",
        ServiceRequestStatus.WaitingSupplement => "Chờ bổ sung",
        ServiceRequestStatus.Completed => "Hoàn thành",
        ServiceRequestStatus.Rejected => "Từ chối",
        ServiceRequestStatus.Cancelled => "Đã hủy",
        _ => status.ToString()
    };

    public static string Of(FeedbackStatus status) => status switch
    {
        FeedbackStatus.Submitted => "Đã gửi",
        FeedbackStatus.Received => "Đã tiếp nhận",
        FeedbackStatus.Assigned => "Đã phân công",
        FeedbackStatus.Processing => "Đang xử lý",
        FeedbackStatus.Resolved => "Đã giải quyết",
        FeedbackStatus.Rejected => "Từ chối",
        FeedbackStatus.Closed => "Đã đóng",
        _ => status.ToString()
    };
}
