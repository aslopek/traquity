package de.as.traquity.notification.dividendannouncement.datasource;

import de.as.traquity.common.authorization.CanReadDividendAnnouncements;
import de.as.traquity.common.authorization.CanWriteDividendAnnouncements;
import de.as.traquity.notification.dividendannouncement.api.controller.DividendAnnouncementDataSourceApiDelegate;
import de.as.traquity.notification.dividendannouncement.api.model.DividendAnnouncementDataSourceCreateDto;
import de.as.traquity.notification.dividendannouncement.api.model.DividendAnnouncementDataSourceReadDto;
import de.as.traquity.notification.dividendannouncement.api.model.DividendAnnouncementDataSourceUpdateDto;
import java.net.URI;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
class DividendAnnouncementDataSourceController implements DividendAnnouncementDataSourceApiDelegate {

  private static final String DATA_SOURCE_URI_PATTERN = "/notifications/dividend-announcements/data-sources/%d";

  private final DividendAnnouncementDataSourceService dividendAnnouncementDataSourceService;
  private final DividendAnnouncementDataSourceMapper dividendAnnouncementDataSourceMapper;

  @Override
  @CanWriteDividendAnnouncements
  public ResponseEntity<DividendAnnouncementDataSourceReadDto> createDividendAnnouncementDataSource(
      DividendAnnouncementDataSourceCreateDto dividendAnnouncementDataSourceCreateDto) {
    DividendAnnouncementDataSource dataSource =
        dividendAnnouncementDataSourceMapper.fromCreateDto(dividendAnnouncementDataSourceCreateDto);
    dataSource = dividendAnnouncementDataSourceService.createDataSource(dataSource);
    DividendAnnouncementDataSourceReadDto responseBody = dividendAnnouncementDataSourceMapper.toDto(dataSource);
    URI locationHeader = URI.create(String.format(DATA_SOURCE_URI_PATTERN, dataSource.getId()));
    return ResponseEntity.created(locationHeader).body(responseBody);
  }

  @Override
  @CanWriteDividendAnnouncements
  public ResponseEntity<DividendAnnouncementDataSourceReadDto> updateDividendAnnouncementDataSource(Long id,
                                                                                                    DividendAnnouncementDataSourceUpdateDto dividendAnnouncementDataSourceUpdateDto) {
    DividendAnnouncementDataSource dataSource =
        dividendAnnouncementDataSourceMapper.fromUpdateDto(dividendAnnouncementDataSourceUpdateDto);
    dataSource.setId(id);
    dataSource = dividendAnnouncementDataSourceService.updateDataSource(dataSource);
    DividendAnnouncementDataSourceReadDto responseBody = dividendAnnouncementDataSourceMapper.toDto(dataSource);
    return ResponseEntity.ok(responseBody);
  }

  @Override
  @CanWriteDividendAnnouncements
  public ResponseEntity<Void> deleteDividendAnnouncementDataSource(Long id) {
    dividendAnnouncementDataSourceService.deleteDataSource(id);
    return ResponseEntity.noContent().build();
  }

  @Override
  @CanReadDividendAnnouncements
  public ResponseEntity<List<DividendAnnouncementDataSourceReadDto>> getDividendAnnouncementDataSources() {
    List<DividendAnnouncementDataSourceReadDto> responseBody =
        dividendAnnouncementDataSourceService.getDataSources().stream().map(dividendAnnouncementDataSourceMapper::toDto)
            .toList();
    return ResponseEntity.ok(responseBody);
  }
}
