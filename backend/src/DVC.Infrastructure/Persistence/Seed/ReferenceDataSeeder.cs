using DVC.Domain.Announcements;
using DVC.Domain.Catalog;
using DVC.Domain.Common;
using DVC.Domain.Feedback;
using DVC.Domain.ServicePoints;
using Microsoft.EntityFrameworkCore;

namespace DVC.Infrastructure.Persistence.Seed;

/// <summary>Idempotently seeds reference data that the portal needs out of the box.</summary>
public static class ReferenceDataSeeder
{
    private static readonly (string Code, string Name)[] FeedbackCategories =
    {
        ("road", "Hạ tầng giao thông"),
        ("env", "Môi trường"),
        ("flood", "Ngập lụt"),
        ("security", "An ninh trật tự"),
        ("construct", "Xây dựng"),
        ("service", "Thái độ phục vụ"),
        ("fire", "Phòng cháy chữa cháy"),
        ("abuse", "Lạm quyền"),
        ("fraud", "Gian lận")
    };

    private static readonly (string Code, string Name, string NameEn)[] ServiceCategories =
    {
        ("hotich", "Hộ tịch", "Civil registration"),
        ("cutru", "Căn cước & Cư trú", "ID & Residence"),
        ("datdai", "Đất đai – Xây dựng", "Land & Construction"),
        ("kinhdoanh", "Đăng ký kinh doanh", "Business registration"),
        ("giaoduc", "Giáo dục", "Education"),
        ("yte", "Y tế – Bảo hiểm xã hội", "Health & Insurance"),
        ("giaothong", "Giao thông vận tải", "Transportation"),
        ("tuphap", "Tư pháp – Công chứng", "Justice & Notary"),
    };

    private static readonly (string Code, string Category, string Name, string NameEn, string Description, string DescriptionEn,
        string Documents, int Days, decimal Fee, ServiceLevel Level, bool Featured)[] Services =
    {
        ("svc01", "hotich", "Đăng ký khai sinh", "Birth registration",
            "Đăng ký khai sinh cho trẻ em trong vòng 60 ngày kể từ ngày sinh. Có thể thực hiện liên thông cùng đăng ký thường trú và cấp thẻ BHYT.",
            "Register a birth within 60 days. Can be combined with residence registration and health insurance card issuance.",
            "Tờ khai đăng ký khai sinh (theo mẫu)\nGiấy chứng sinh do cơ sở y tế cấp\nCCCD của cha/mẹ\nGiấy chứng nhận kết hôn (nếu có)",
            1, 0, ServiceLevel.Level4, true),
        ("svc02", "cutru", "Cấp thẻ Căn cước công dân", "Citizen ID card issuance",
            "Cấp mới, cấp đổi, cấp lại thẻ Căn cước công dân gắn chip cho công dân từ đủ 14 tuổi.",
            "New issuance, renewal, or replacement of chip-based citizen ID cards for citizens aged 14+.",
            "Phiếu thu nhận thông tin CCCD\nSổ hộ khẩu hoặc giấy tờ chứng minh cư trú\nCMND/CCCD cũ (nếu cấp đổi)",
            7, 30000, ServiceLevel.Level3, true),
        ("svc03", "hotich", "Đăng ký kết hôn", "Marriage registration",
            "Đăng ký kết hôn cho công dân Việt Nam cư trú trong nước. Hai bên nam nữ cùng có mặt khi nhận Giấy chứng nhận kết hôn.",
            "Marriage registration for Vietnamese citizens residing in the country. Both parties must be present to receive the certificate.",
            "Tờ khai đăng ký kết hôn\nCCCD của hai bên\nGiấy xác nhận tình trạng hôn nhân",
            3, 0, ServiceLevel.Level4, true),
        ("svc04", "cutru", "Đăng ký thường trú", "Permanent residence registration",
            "Đăng ký thường trú tại chỗ ở hợp pháp trên địa bàn TP. Quảng Ngãi qua Cổng dịch vụ công.",
            "Register permanent residence at a legal residence in Quang Ngai City via the service portal.",
            "Tờ khai thay đổi thông tin cư trú\nGiấy tờ chứng minh chỗ ở hợp pháp",
            5, 0, ServiceLevel.Level4, true),
        ("svc05", "hotich", "Cấp giấy xác nhận tình trạng hôn nhân", "Certificate of marital status",
            "Cấp giấy xác nhận tình trạng hôn nhân cho công dân để sử dụng trong nước hoặc nước ngoài.",
            "Issuance of marital status certificate for domestic or international use.",
            "Tờ khai cấp giấy xác nhận tình trạng hôn nhân\nCCCD",
            3, 0, ServiceLevel.Level4, false),
        ("svc06", "datdai", "Cấp giấy phép xây dựng nhà ở riêng lẻ", "Private housing construction permit",
            "Cấp giấy phép xây dựng mới nhà ở riêng lẻ tại đô thị trên địa bàn thành phố.",
            "New construction permit for private housing in urban areas of the city.",
            "Đơn đề nghị cấp giấy phép xây dựng\nGiấy tờ chứng minh quyền sử dụng đất\nBản vẽ thiết kế xây dựng (2 bộ)",
            15, 75000, ServiceLevel.Level3, true),
        ("svc07", "kinhdoanh", "Đăng ký hộ kinh doanh", "Household business registration",
            "Đăng ký thành lập hộ kinh doanh cá thể; nhận kết quả trong 3 ngày làm việc.",
            "Register a household business; results within 3 working days.",
            "Giấy đề nghị đăng ký hộ kinh doanh\nCCCD của chủ hộ kinh doanh\nBiên bản họp thành viên hộ gia đình (nếu có)",
            3, 100000, ServiceLevel.Level4, true),
        ("svc08", "yte", "Cấp lại thẻ BHYT do mất, hỏng", "Health insurance card reissuance",
            "Cấp lại thẻ bảo hiểm y tế do bị mất, rách, hỏng; không thay đổi thông tin.",
            "Reissue lost or damaged health insurance cards; no information changes.",
            "Tờ khai tham gia, điều chỉnh thông tin BHYT",
            3, 0, ServiceLevel.Level4, false),
        ("svc09", "giaothong", "Đổi giấy phép lái xe", "Driving license renewal",
            "Đổi giấy phép lái xe do ngành giao thông vận tải cấp (sắp hết hạn hoặc hư hỏng).",
            "Renew driving licenses issued by the transport authority (expiring or damaged).",
            "Đơn đề nghị đổi giấy phép lái xe\nGiấy khám sức khỏe của người lái xe\nBản sao GPLX, CCCD",
            5, 135000, ServiceLevel.Level3, false),
        ("svc10", "tuphap", "Cấp phiếu lý lịch tư pháp", "Criminal record certificate",
            "Cấp phiếu lý lịch tư pháp số 1, số 2 cho công dân Việt Nam cư trú tại tỉnh.",
            "Issuance of criminal record certificates No. 1 and No. 2 for residents.",
            "Tờ khai yêu cầu cấp phiếu lý lịch tư pháp\nCCCD",
            10, 200000, ServiceLevel.Level4, false),
        ("svc11", "giaoduc", "Xác nhận tốt nghiệp tạm thời", "Temporary graduation certificate",
            "Cấp giấy xác nhận tốt nghiệp tạm thời cho học sinh THPT trong thời gian chờ bằng chính thức.",
            "Temporary graduation confirmation for high school students awaiting official diplomas.",
            "Đơn đề nghị xác nhận\nCCCD",
            2, 0, ServiceLevel.Level4, false),
        ("svc12", "datdai", "Đăng ký biến động đất đai", "Land change registration",
            "Đăng ký biến động quyền sử dụng đất khi chuyển nhượng, tặng cho, thừa kế.",
            "Register land use right changes for transfers, gifts, or inheritance.",
            "Đơn đăng ký biến động\nGiấy chứng nhận quyền sử dụng đất\nHợp đồng chuyển nhượng có công chứng",
            10, 50000, ServiceLevel.Level3, false),
    };

    private static readonly (string Code, string Name, string NameEn, ServicePointType Type, string Address, int? WardCode,
        decimal Lat, decimal Lng, string Phone, string Email, string Website, string Hours, string[] Services)[] ServicePoints =
    {
        ("sp01", "Trung tâm Phục vụ hành chính công tỉnh Quảng Ngãi",
            "Quang Ngai Provincial Public Administration Center", ServicePointType.AdminCenter,
            "54 Hùng Vương, P. Cẩm Thành", 21025, 15.1205m, 108.7965m,
            "0255 3712 345", "hcc@quangngai.gov.vn", "dichvucong.quangngai.gov.vn", "07:00 – 11:30, 13:30 – 17:00 || 07:30 – 11:30",
            new[] { "svc01", "svc03", "svc04", "svc05", "svc06", "svc07", "svc10", "svc12" }),
        ("sp02", "Công an TP. Quảng Ngãi — Bộ phận cấp CCCD",
            "Quang Ngai City Police — ID Card Division", ServicePointType.Police,
            "142 Lê Trung Đình, P. Trần Hưng Đạo", null, 15.1248m, 108.7891m,
            "0255 3822 218", "congan.tpqn@quangngai.gov.vn", "", "07:30 – 11:30, 13:30 – 17:00 || 07:30 – 11:30",
            new[] { "svc02", "svc04" }),
        ("sp03", "Bộ phận Một cửa UBND phường Cẩm Thành",
            "Cam Thanh Ward One-Stop Service Desk", ServicePointType.Ubnd,
            "15 Phan Đình Phùng, P. Cẩm Thành", 21025, 15.1172m, 108.8014m,
            "0255 3826 471", "camthanh@quangngai.gov.vn", "", "07:00 – 11:30, 13:30 – 17:00 || Nghỉ",
            new[] { "svc01", "svc03", "svc05", "svc11" }),
        ("sp04", "Bộ phận Một cửa UBND phường Trương Quang Trọng",
            "Truong Quang Trong Ward One-Stop Service Desk", ServicePointType.Ubnd,
            "88 Quang Trung, P. Trương Quang Trọng", 21172, 15.1312m, 108.7842m,
            "0255 3842 190", "tqtrong@quangngai.gov.vn", "", "07:00 – 11:30, 13:30 – 17:00 || Nghỉ",
            new[] { "svc01", "svc03", "svc04", "svc05" }),
        ("sp05", "Bảo hiểm xã hội TP. Quảng Ngãi",
            "Quang Ngai City Social Insurance Office", ServicePointType.Ubnd,
            "208 Nguyễn Nghiêm, P. Nghĩa Lộ", 21028, 15.1146m, 108.7918m,
            "0255 3818 802", "bhxh.tpqn@vss.gov.vn", "baohiemxahoi.gov.vn", "07:30 – 11:30, 13:30 – 17:00 || Nghỉ",
            new[] { "svc08" }),
        ("sp06", "Bưu điện TP. Quảng Ngãi — Điểm tiếp nhận hồ sơ",
            "Quang Ngai City Post Office — Application Intake", ServicePointType.Ubnd,
            "02 Phan Bội Châu, P. Chánh Lộ", null, 15.1086m, 108.8052m,
            "0255 3823 444", "qnipost@vnpost.vn", "vnpost.vn", "07:00 – 18:00 || 07:00 – 12:00",
            new[] { "svc09", "svc10", "svc02" }),
    };

    public static async Task SeedAsync(AppDbContext db, CancellationToken ct = default)
    {
        await SeedFeedbackCategoriesAsync(db, ct);
        await SeedAnnouncementsAsync(db, ct);
        await SeedCatalogAsync(db, ct);
        await SeedServicePointsAsync(db, ct);
    }

    private static async Task SeedFeedbackCategoriesAsync(AppDbContext db, CancellationToken ct)
    {
        var existing = await db.FeedbackCategories.Select(c => c.Code).ToListAsync(ct);
        var present = new HashSet<string>(existing, StringComparer.OrdinalIgnoreCase);

        var added = false;
        foreach (var (code, name) in FeedbackCategories)
        {
            if (present.Contains(code)) continue;
            db.FeedbackCategories.Add(new FeedbackCategory { Code = code, Name = name });
            added = true;
        }

        if (added)
            await db.SaveChangesAsync(ct);
    }

    private static async Task SeedAnnouncementsAsync(AppDbContext db, CancellationToken ct)
    {
        if (await db.Announcements.AnyAsync(ct)) return;

        db.Announcements.AddRange(
            new Announcement
            {
                Tag = "thongbao",
                Date = new DateOnly(2026, 6, 9),
                TitleVi = "Từ 15/6: tiếp nhận hồ sơ cấp đổi CCCD cả sáng thứ Bảy tại Công an TP. Quảng Ngãi",
                TitleEn = "From Jun 15: ID card renewals accepted Saturday mornings at City Police",
                BodyVi = "Nhằm giảm tải cho người dân trong giờ hành chính, từ ngày 15/6/2026, Công an TP. Quảng Ngãi tổ chức tiếp nhận hồ sơ cấp đổi, cấp lại thẻ Căn cước công dân vào sáng thứ Bảy hàng tuần (07:30 – 11:30) tại trụ sở 142 Lê Trung Đình.\n\nNgười dân nên đặt lịch trước qua Cổng Dịch vụ công để được phục vụ nhanh nhất. Khi đi mang theo CCCD cũ (nếu có) và mã đặt lịch.",
                BodyEn = "To reduce weekday congestion, from June 15, 2026 the City Police will accept ID card renewal and replacement applications on Saturday mornings (07:30 – 11:30) at 142 Le Trung Dinh.\n\nCitizens should book an appointment via the Service Portal in advance and bring their old ID card (if any) plus the booking code."
            },
            new Announcement
            {
                Tag = "huongdan",
                Date = new DateOnly(2026, 6, 6),
                TitleVi = "Hướng dẫn nộp hồ sơ khai sinh liên thông 3 trong 1 (khai sinh – thường trú – BHYT)",
                TitleEn = "Guide: 3-in-1 combined birth registration (birth – residence – insurance)",
                BodyVi = "Thủ tục liên thông 3 trong 1 cho phép cha mẹ thực hiện đồng thời: đăng ký khai sinh, đăng ký thường trú và cấp thẻ BHYT cho trẻ dưới 6 tuổi chỉ với một lần nộp hồ sơ trực tuyến.\n\nHồ sơ gồm: tờ khai điện tử (kê khai trực tiếp trên Cổng), giấy chứng sinh, CCCD của cha/mẹ. Kết quả trả trong 3 ngày làm việc qua bưu điện hoặc nhận trực tiếp tại Bộ phận Một cửa.",
                BodyEn = "The 3-in-1 combined procedure lets parents simultaneously register a birth, register permanent residence, and obtain a health insurance card for children under 6 — with a single online application.\n\nRequired: the online declaration form, the birth certificate from the medical facility, and parents’ ID cards. Results are returned within 3 working days by post or at the One-Stop Desk."
            },
            new Announcement
            {
                Tag = "thongbao",
                Date = new DateOnly(2026, 6, 1),
                TitleVi = "Trung tâm Phục vụ hành chính công tỉnh chuyển về trụ sở mới 54 Hùng Vương từ 01/7/2026",
                TitleEn = "Provincial Administration Center moving to 54 Hung Vuong from Jul 1, 2026",
                BodyVi = "Từ ngày 01/7/2026, Trung tâm Phục vụ hành chính công tỉnh Quảng Ngãi chuyển toàn bộ hoạt động tiếp nhận và trả kết quả về trụ sở mới tại 54 Hùng Vương, P. Cẩm Thành.\n\nTrong tuần đầu chuyển đổi (01/7 – 05/7), Trung tâm bố trí bàn hướng dẫn tại cả trụ sở cũ và mới. Các lịch hẹn đã đặt trước vẫn được giữ nguyên giá trị.",
                BodyEn = "From July 1, 2026, the Provincial Public Administration Center will move all intake and result-return operations to its new office at 54 Hung Vuong, Cam Thanh Ward.\n\nDuring the first transition week (Jul 1–5), help desks will operate at both the old and new locations. Existing appointments remain valid."
            },
            new Announcement
            {
                Tag = "khancap",
                Date = new DateOnly(2026, 5, 26),
                TitleVi = "Cảnh báo: xuất hiện tin nhắn giả mạo Cổng DVC yêu cầu cung cấp OTP — tuyệt đối không cung cấp",
                TitleEn = "Warning: fake portal SMS requesting OTP codes — never share your OTP",
                BodyVi = "Hiện có đối tượng giả mạo tin nhắn thương hiệu “Cổng DVC” yêu cầu người dân cung cấp mã OTP để “xác minh hồ sơ”. Đây là hành vi lừa đảo chiếm đoạt tài khoản.\n\nCổng Dịch vụ công KHÔNG BAO GIỜ yêu cầu cung cấp OTP qua tin nhắn hoặc điện thoại. Nếu nhận được yêu cầu tương tự, vui lòng báo ngay tổng đài 1900 1096 hoặc gửi phản ánh trên Cổng.",
                BodyEn = "Scammers are sending SMS impersonating the Service Portal, asking citizens for OTP codes to “verify applications”. This is account-theft fraud.\n\nThe Service Portal NEVER asks for OTP codes via SMS or phone. If you receive such a request, report it immediately via hotline 1900 1096 or the portal’s feedback feature."
            });

        await db.SaveChangesAsync(ct);
    }

    private static async Task SeedCatalogAsync(AppDbContext db, CancellationToken ct)
    {
        if (await db.PublicServices.AnyAsync(ct)) return;

        var categories = new Dictionary<string, ServiceCategory>();
        for (var i = 0; i < ServiceCategories.Length; i++)
        {
            var (code, name, nameEn) = ServiceCategories[i];
            categories[code] = await EnsureCategoryAsync(db, code, name, nameEn, i + 1, ct);
        }

        foreach (var s in Services)
        {
            db.PublicServices.Add(new PublicService
            {
                CategoryId = categories[s.Category].Id,
                Code = s.Code,
                Name = s.Name,
                NameEn = s.NameEn,
                Description = s.Description,
                DescriptionEn = s.DescriptionEn,
                RequiredDocuments = s.Documents,
                ProcessingTimeDays = s.Days,
                Fee = s.Fee,
                ServiceLevel = s.Level,
                IsFeatured = s.Featured
            });
        }

        await db.SaveChangesAsync(ct);
    }

    private static async Task SeedServicePointsAsync(AppDbContext db, CancellationToken ct)
    {
        if (await db.ServicePoints.AnyAsync(ct)) return;

        var serviceIds = await db.PublicServices.ToDictionaryAsync(s => s.Code, s => s.Id, ct);
        foreach (var p in ServicePoints)
        {
            var point = new ServicePoint
            {
                Code = p.Code,
                Name = p.Name,
                NameEn = p.NameEn,
                Type = p.Type,
                Address = p.Address,
                ProvinceCode = 51,
                WardCode = p.WardCode,
                Latitude = p.Lat,
                Longitude = p.Lng,
                Phone = p.Phone,
                Email = p.Email,
                Website = p.Website,
                WorkingHours = p.Hours
            };
            foreach (var code in p.Services)
                if (serviceIds.TryGetValue(code, out var serviceId))
                    point.Services.Add(new ServicePointService { ServicePointId = point.Id, PublicServiceId = serviceId });
            db.ServicePoints.Add(point);
        }

        await db.SaveChangesAsync(ct);
    }

    private static async Task<ServiceCategory> EnsureCategoryAsync(
        AppDbContext db, string code, string name, string nameEn, int displayOrder, CancellationToken ct)
    {
        var existing = await db.ServiceCategories.FirstOrDefaultAsync(c => c.Code == code, ct);
        if (existing is not null) return existing;

        var category = new ServiceCategory { Code = code, Name = name, NameEn = nameEn, DisplayOrder = displayOrder };
        db.ServiceCategories.Add(category);
        return category;
    }
}
